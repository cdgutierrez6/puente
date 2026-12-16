import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DANE_DIVIPOLA } from "../../../../scripts/geo/fuentes";

/**
 * Invariantes ESTÁTICOS de la migración M1 (T3.2). No necesitan BD: leen schema.prisma y el SQL.
 * Existen porque son promesas del plan que alguien podría romper "sin querer" en una migración
 * futura: ser aditiva, ser reversible y NO relajar Caso.codMpio (decisión D8, 3 confirmaciones).
 */
const RAIZ = join(__dirname, "../../../..");
const leer = (...p: string[]) => readFileSync(join(RAIZ, ...p), "utf8").replace(/\r\n/g, "\n");

const carpetaM1 = readdirSync(join(RAIZ, "prisma/migrations")).find((n) => n.endsWith("_m1_geo_unidad_aditiva"));
const up = carpetaM1 ? leer("prisma/migrations", carpetaM1, "migration.sql") : "";
const down = carpetaM1 ? leer("prisma/migrations", carpetaM1, "down.sql") : "";
const schema = leer("prisma/schema.prisma");

function bloque(tipo: "model" | "enum", nombre: string): string {
  const m = new RegExp(`^${tipo} ${nombre} \\{\\n([\\s\\S]*?)^\\}`, "m").exec(schema);
  if (!m) throw new Error(`No se encontró ${tipo} ${nombre} en schema.prisma`);
  return m[1];
}

describe("migración M1: geografía aditiva", () => {
  it("existe la carpeta de la migración con up y down", () => {
    expect(carpetaM1).toBeDefined();
    expect(up.length).toBeGreaterThan(0);
    expect(down.length).toBeGreaterThan(0);
  });

  it("es ADITIVA: ni DROP ni cambios de tipo ni NOT NULL sobre tablas existentes en el up", () => {
    const sinComentarios = up.replace(/--.*$/gm, "");
    expect(sinComentarios).not.toMatch(/\bDROP\b/i);
    expect(sinComentarios).not.toMatch(/ALTER COLUMN|RENAME|SET NOT NULL|DROP NOT NULL/i);
    // El único ALTER TABLE sobre una tabla preexistente que añade columnas es caso."geoUnidadId".
    const adds = [...sinComentarios.matchAll(/ALTER TABLE "(\w+)" ADD COLUMN/g)].map((x) => x[1]);
    expect(adds).toEqual(["caso"]);
  });

  it("es idempotente: todo CREATE usa IF NOT EXISTS y las constraints se protegen", () => {
    const sinComentarios = up.replace(/--.*$/gm, "");
    for (const l of sinComentarios.split("\n").filter((x) => /^CREATE (TABLE|INDEX|UNIQUE INDEX)/.test(x))) {
      expect(l).toMatch(/IF NOT EXISTS/);
    }
    expect(sinComentarios).toMatch(/ADD COLUMN IF NOT EXISTS "geoUnidadId"/);
  });

  it("es REVERSIBLE: el down quita todo lo que el up crea, y nada más", () => {
    const creadas = [...up.matchAll(/CREATE TABLE IF NOT EXISTS "(\w+)"/g)].map((x) => x[1]).sort();
    const quitadas = [...down.matchAll(/DROP TABLE IF EXISTS "(\w+)"/g)].map((x) => x[1]).sort();
    expect(creadas).toEqual(["geo_fuente_release", "geo_unidad", "geo_unidad_nombre", "organizacion_cobertura"]);
    expect(quitadas).toEqual(creadas);
    expect(down).toMatch(/DROP COLUMN IF EXISTS "geoUnidadId"/);
    expect(down).toMatch(/DROP TYPE IF EXISTS "GeoFuente"/);
    // Orden: lo que depende de geo_unidad se quita antes que geo_unidad.
    expect(down.indexOf('DROP TABLE IF EXISTS "organizacion_cobertura"')).toBeLessThan(down.indexOf('DROP TABLE IF EXISTS "geo_unidad"'));
    expect(down.indexOf('DROP CONSTRAINT IF EXISTS "caso_geoUnidadId_fkey"')).toBeLessThan(down.indexOf('DROP TABLE IF EXISTS "geo_unidad"'));
  });

  it("D8: Caso.codMpio NO se relaja (sigue obligatorio, Char(5), con FK a Municipio)", () => {
    const caso = bloque("model", "Caso");
    expect(caso).toMatch(/^\s*codMpio\s+String\s+@db\.Char\(5\)\s*$/m); // sin '?'
    expect(caso).toMatch(/@relation\(fields: \[codMpio\], references: \[codDane\], onDelete: Restrict\)/);
    expect(up.replace(/--.*$/gm, "")).not.toMatch(/codMpio/);
  });

  it("Caso gana UNA sola columna: geoUnidadId nullable, con FK SetNull", () => {
    const caso = bloque("model", "Caso");
    expect(caso).toMatch(/^\s*geoUnidadId\s+String\?\s+@db\.Uuid/m);
    expect(caso).toMatch(/fields: \[geoUnidadId\], references: \[id\], onDelete: SetNull/);
    expect(up).toMatch(/"caso_geoUnidadId_fkey"[\s\S]*ON DELETE SET NULL/);
  });

  it("las tablas DANE existentes no cambian de forma (siguen con sus claves y sin campos geo nuevos)", () => {
    expect(bloque("model", "Municipio")).not.toMatch(/geo/i);
    expect(bloque("model", "Departamento")).not.toMatch(/geo/i);
    expect(bloque("model", "ZonaBase")).not.toMatch(/geo/i);
    expect(bloque("model", "Organizacion")).toMatch(/zonaCoberturaCodMpio\s+String\[\]/); // se conserva
  });

  it("los CHECK de la BD sostienen el modelo: nivel, ruta, padre, legacyCodDane solo en CO nivel 2", () => {
    for (const nombre of ["geo_unidad_nivel_chk", "geo_unidad_ruta_chk", "geo_unidad_padre_chk", "geo_unidad_legacy_chk", "geo_unidad_vigencia_chk", "geo_unidad_centroide_chk"]) {
      expect(up).toContain(nombre);
    }
    expect(up).toMatch(/"legacyCodDane" IS NULL OR \("paisIso2" = 'CO' AND "nivel" = 2\)/);
  });

  it("no hay borrado en cascada desde unidades hacia datos de casos (ids estables, validoHasta en vez de borrar)", () => {
    // Solo los NOMBRES de una unidad caen con ella; los casos y las coberturas nunca.
    for (const fk of ["caso_geoUnidadId_fkey", "organizacion_cobertura_geoUnidadId_fkey"]) {
      const m = new RegExp(`"${fk}"[\\s\\S]*?ON DELETE (\\w+(?: \\w+)?)`).exec(up);
      expect(m?.[1]).not.toBe("CASCADE");
    }
    expect(bloque("model", "GeoUnidad")).toMatch(/validoHasta\s+DateTime\?/);
  });
});

describe("procedencia de DANE", () => {
  it("la licencia que se guarda en cada release es la de scripts/geo/fuentes.ts (una sola fuente de verdad)", () => {
    const seed = leer("scripts/seed-geo-mundial.ts");
    expect(seed).toMatch(/sincronizarGeoColombia\(prisma, DANE_DIVIPOLA/);
    expect(DANE_DIVIPOLA.licencia).toBe("CC-BY-SA-4.0");
  });
});
