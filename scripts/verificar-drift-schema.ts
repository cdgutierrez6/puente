// Verifica que `prisma/schema.prisma` coincide con lo que dejan las migraciones. Reemplaza al
// `prisma migrate diff --exit-code` pelado del CI, que daba un falso positivo permanente.
//
// POR QUÉ EXISTE: la migración M1 crea `geo_unidad_ruta_idx` con `text_pattern_ops` (permite
// `WHERE ruta LIKE 'CO/05/%'` usando índice) y el schema lo declara con `ops: raw(...)`. Prisma 6
// no sabe introspeccionar las clases de operador `raw`, así que SIEMPRE propone borrar y recrear
// ese índice aunque sea idéntico. Comprobado: la BD migrada de tests y el schema dan ese par
// DropIndex/CreateIndex y nada más.
//
// QUÉ HACE: pide el SQL del diff, descarta ÚNICAMENTE ese par exacto y falla ante cualquier otra
// diferencia. Para que el descarte no esconda un índice ausente o degradado, comprueba además en
// la BD real que el índice existe y usa `text_pattern_ops`.
//
// Uso (CI): npx tsx scripts/verificar-drift-schema.ts   (lee DIRECT_URL del entorno)

import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** El par que Prisma 6 reporta siempre para un índice `raw(...)`, normalizado (ver arriba). */
export const FALSO_POSITIVO_RUTA = [
  'DROP INDEX "geo_unidad_ruta_idx"',
  'CREATE INDEX "geo_unidad_ruta_idx" ON "geo_unidad"("ruta" text_pattern_ops)',
] as const;

/** Sentencias SQL del script, sin comentarios y con los espacios normalizados. */
export function sentenciasDelScript(script: string): string[] {
  return script
    .split("\n")
    .filter((linea) => !linea.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 0);
}

export interface ResultadoDrift {
  /** Diferencias reales entre schema y migraciones. Vacío = sin drift. */
  readonly diferencias: string[];
  /** true si el script traía el par conocido de `raw(...)` y se descartó. */
  readonly descartoFalsoPositivo: boolean;
}

/**
 * Descarta el falso positivo conocido SOLO si vienen las dos sentencias juntas. Un DROP sin su
 * CREATE (o al revés) significa que el índice realmente falta o sobra: eso sí es drift.
 */
export function evaluarDrift(script: string): ResultadoDrift {
  const sentencias = sentenciasDelScript(script);
  const vienenAmbas = FALSO_POSITIVO_RUTA.every((conocida) => sentencias.includes(conocida));
  if (!vienenAmbas) return { diferencias: sentencias, descartoFalsoPositivo: false };
  const resto = sentencias.filter((s) => !(FALSO_POSITIVO_RUTA as readonly string[]).includes(s));
  return { diferencias: resto, descartoFalsoPositivo: true };
}

/** `true` si la definición real del índice usa `text_pattern_ops`. */
export function indiceUsaTextPatternOps(indexdef: string | undefined): boolean {
  return indexdef !== undefined && indexdef.includes("text_pattern_ops");
}

async function leerDefinicionDelIndice(): Promise<string | undefined> {
  // Import dinámico: el módulo se importa desde tests unitarios, que no deben abrir una conexión.
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const filas = await prisma.$queryRaw<Array<{ indexdef: string }>>`
      SELECT indexdef FROM pg_indexes WHERE tablename = 'geo_unidad' AND indexname = 'geo_unidad_ruta_idx'`;
    return filas[0]?.indexdef;
  } finally {
    await prisma.$disconnect();
  }
}

async function main(): Promise<number> {
  const urlBd = process.env.DIRECT_URL;
  if (!urlBd) {
    console.error("Falta DIRECT_URL: es la BD ya migrada contra la que se compara el schema.");
    return 1;
  }
  // Se invoca el CLI de Prisma con el propio Node: sin `npx` ni shell, el mismo comando sirve en
  // Linux (CI) y en Windows, y la URL de la BD no pasa por un intérprete de comandos.
  const cliPrisma = createRequire(import.meta.url).resolve("prisma/build/index.js");
  const script = execFileSync(
    process.execPath,
    [cliPrisma, "migrate", "diff", "--from-url", urlBd, "--to-schema-datamodel", "prisma/schema.prisma", "--script"],
    { encoding: "utf8" },
  );
  const { diferencias, descartoFalsoPositivo } = evaluarDrift(script);

  if (diferencias.length > 0) {
    console.error("schema.prisma NO coincide con las migraciones. Falta una migración o sobra un cambio:");
    for (const sentencia of diferencias) console.error(`  - ${sentencia};`);
    return 2;
  }
  if (descartoFalsoPositivo) {
    const definicion = await leerDefinicionDelIndice();
    if (!indiceUsaTextPatternOps(definicion)) {
      console.error(`geo_unidad_ruta_idx no usa text_pattern_ops en la BD (definición real: ${definicion ?? "no existe"}).`);
      return 2;
    }
    console.log("OK: schema y migraciones coinciden (índice raw text_pattern_ops verificado en la BD).");
    return 0;
  }
  console.log("OK: schema y migraciones coinciden.");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then(
    (codigo) => process.exit(codigo),
    (error: unknown) => {
      console.error(error);
      process.exit(1);
    },
  );
}
