import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { auditarGeoColombia } from "../auditoria";
import { sincronizarGeoColombia } from "../sincronizar";

/**
 * Integración M1: contra Postgres real. Prueba lo que los unit tests no pueden: los CHECK, el 1:1
 * `Municipio <-> GeoUnidad` sobre la BD, la idempotencia del seed y que `Caso.codMpio` sigue
 * siendo obligatorio. Usa su propio departamento ("95") para no pisar a otros archivos.
 */
const prisma = new PrismaClient();
const PROCEDENCIA = { licencia: "CC-BY-SA-4.0", atribucion: "test" };
const DEPTO = "95";
const MPIO = "95001";
const MPIO_SIN_CENTROIDE = "95002";

let incidenteId: string;

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "GEO TEST" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "GEO UNO", tipo: "MUNICIPIO", lat: 4.5, lng: -74.1 },
    update: { lat: 4.5, lng: -74.1 },
  });
  await prisma.municipio.upsert({
    where: { codDane: MPIO_SIN_CENTROIDE },
    create: { codDane: MPIO_SIN_CENTROIDE, codDepto: DEPTO, nombre: "GEO DOS", tipo: "MUNICIPIO" },
    update: {},
  });
  incidenteId = (await prisma.incidente.create({ data: { nombre: "geo m1 test", tipo: "OTRO" } })).id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { incidenteId } });
  await prisma.incidente.delete({ where: { id: incidenteId } });
  await prisma.$disconnect();
});

describe("M1: geo_unidad sobre Postgres", () => {
  it("el seed es idempotente: dos corridas no duplican ni cambian ids", async () => {
    await sincronizarGeoColombia(prisma, PROCEDENCIA);
    const antes = await prisma.geoUnidad.findUniqueOrThrow({ where: { legacyCodDane: MPIO } });
    const total = await prisma.geoUnidad.count();
    await sincronizarGeoColombia(prisma, PROCEDENCIA);
    const despues = await prisma.geoUnidad.findUniqueOrThrow({ where: { legacyCodDane: MPIO } });
    expect(despues.id).toBe(antes.id);
    expect(await prisma.geoUnidad.count()).toBe(total);
  });

  it("INVARIANTE: todo Municipio tiene exactamente una GeoUnidad con su centroide, y no sobra ninguna", async () => {
    await sincronizarGeoColombia(prisma, PROCEDENCIA);
    const informe = await auditarGeoColombia(prisma);
    expect(informe.violaciones).toEqual([]);
    expect(await prisma.geoUnidad.count({ where: { legacyCodDane: { not: null } } })).toBeGreaterThanOrEqual(
      await prisma.municipio.count(),
    );
  });

  it("jerarquía: municipio -> departamento -> país, con ruta coherente", async () => {
    const m = await prisma.geoUnidad.findUniqueOrThrow({ where: { legacyCodDane: MPIO }, include: { parent: { include: { parent: true } } } });
    expect(m.ruta).toBe("CO/95/95001");
    expect(m.parent?.ruta).toBe("CO/95");
    expect(m.parent?.parent?.ruta).toBe("CO");
    expect(m.parent?.parent?.parentId).toBeNull();
  });

  it("el backfill enlaza Caso.geoUnidadId con la unidad de su codMpio y no toca los ya enlazados", async () => {
    const caso = await prisma.caso.create({
      data: { incidenteId, codMpio: MPIO, viaIntake: "TERCERO", baseLicitud: "INTERES_VITAL" },
    });
    expect(caso.geoUnidadId).toBeNull(); // la columna es aditiva: nada la rellena solo
    await sincronizarGeoColombia(prisma, PROCEDENCIA);
    const unidad = await prisma.geoUnidad.findUniqueOrThrow({ where: { legacyCodDane: MPIO } });
    expect((await prisma.caso.findUniqueOrThrow({ where: { id: caso.id } })).geoUnidadId).toBe(unidad.id);
    expect((await auditarGeoColombia(prisma)).casosIncoherentes).toBe(0);
  });

  it("D8: Caso.codMpio sigue siendo obligatorio en la BD aunque exista geoUnidadId", async () => {
    const unidad = await prisma.geoUnidad.findUniqueOrThrow({ where: { legacyCodDane: MPIO } });
    await expect(
      prisma.$executeRaw`INSERT INTO "caso" ("id","incidenteId","codMpio","viaIntake","baseLicitud","geoUnidadId","actualizadoEn")
        VALUES (gen_random_uuid(), ${incidenteId}::uuid, NULL, 'TERCERO', 'INTERES_VITAL', ${unidad.id}::uuid, now())`,
    ).rejects.toThrow();
  });

  it("los CHECK rechazan filas que el modelo no permite", async () => {
    const unidad = await prisma.geoUnidad.findUniqueOrThrow({ where: { legacyCodDane: MPIO } });
    const insertar = (nivel: number, ruta: string, pais: string, legacy: string | null, padre: string | null, fuenteId: string) =>
      prisma.$executeRaw`INSERT INTO "geo_unidad" ("id","paisIso2","nivel","parentId","ruta","fuente","fuenteId","legacyCodDane","nombre","creadaEnReleaseId","vistaEnReleaseId")
        VALUES (gen_random_uuid(), ${pais}, ${nivel}, ${padre}::uuid, ${ruta}, 'MANUAL', ${fuenteId}, ${legacy}, 'x', ${unidad.creadaEnReleaseId}::uuid, ${unidad.vistaEnReleaseId}::uuid)`;
    await expect(insertar(4, "CO/a/b/c/d", "CO", null, unidad.id, "chk-nivel")).rejects.toThrow(); // nivel fuera de 0..3
    await expect(insertar(2, "CO/x", "CO", null, unidad.id, "chk-ruta")).rejects.toThrow(); // separadores != nivel
    await expect(insertar(0, "CO", "CO", null, unidad.id, "chk-padre")).rejects.toThrow(); // país con padre
    await expect(insertar(2, "AR/01/02", "AR", "99999", unidad.id, "chk-legacy")).rejects.toThrow(); // legacy fuera de CO
  });

  it("un departamento no se puede borrar mientras tenga hijos (Restrict): ids estables", async () => {
    const depto = await prisma.geoUnidad.findUniqueOrThrow({ where: { fuente_fuenteId: { fuente: "DANE_DIVIPOLA", fuenteId: DEPTO } } });
    await expect(prisma.geoUnidad.delete({ where: { id: depto.id } })).rejects.toThrow();
  });

  it("/api/municipios responde igual: la lista sale de Municipio, no de geo_unidad", async () => {
    const { GET } = await import("@/app/api/municipios/route");
    const { data } = (await (await GET()).json()) as { data: { codDane: string; nombre: string; depto: string }[] };
    const fila = data.find((f) => f.codDane === MPIO);
    expect(fila).toEqual({ codDane: MPIO, nombre: "GEO UNO", depto: "GEO TEST" });
    expect(Object.keys(fila ?? {}).sort()).toEqual(["codDane", "depto", "nombre"]);
  });
});
