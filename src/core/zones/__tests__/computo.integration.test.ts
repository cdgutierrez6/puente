import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { computarIndicesZona, zonasRankeadas } from "../computo";

/** Integración: computa y rankea el índice de zona del incidente activo. */
const prisma = new PrismaClient();
const DEPTO = "96";
const MPIO_A = "96001"; // más impacto → índice mayor
const MPIO_B = "96002";
let incidenteId: string;

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ4" }, update: {} });
  for (const cod of [MPIO_A, MPIO_B]) {
    await prisma.municipio.upsert({
      where: { codDane: cod },
      create: { codDane: cod, codDepto: DEPTO, nombre: `Z ${cod}`, tipo: "MUNICIPIO" },
      update: {},
    });
  }
  // Cerramos cualquier otro incidente activo para aislar el test (el activo es el más reciente).
  incidenteId = (await prisma.incidente.create({ data: { nombre: "zonas test", tipo: "OTRO", fase: "AGUDA" } })).id;
  const mk = (codMpio: string, nivel: "CRITICO" | "MEDIO") => ({
    incidenteId, codMpio, viaIntake: "TERCERO" as const, baseLicitud: "INTERES_VITAL" as const, prioridadNivel: nivel,
  });
  await prisma.caso.createMany({
    data: [mk(MPIO_A, "CRITICO"), mk(MPIO_A, "CRITICO"), mk(MPIO_A, "MEDIO"), mk(MPIO_A, "MEDIO"), mk(MPIO_B, "MEDIO"), mk(MPIO_B, "MEDIO")],
  });
});

afterAll(async () => {
  await prisma.zonaVulnerabilidad.deleteMany({ where: { incidenteId } });
  await prisma.caso.deleteMany({ where: { incidenteId } });
  await prisma.incidente.delete({ where: { id: incidenteId } }).catch(() => {});
  await prisma.municipio.deleteMany({ where: { codDane: { in: [MPIO_A, MPIO_B] } } });
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("computarIndicesZona + zonasRankeadas", () => {
  it("computa, persiste y rankea por índice descendente", async () => {
    const res = await computarIndicesZona(prisma, new Date(), incidenteId);
    expect(res?.zonas).toBe(2);

    const zonas = await zonasRankeadas(prisma, incidenteId);
    const a = zonas.find((z) => z.codMpio === MPIO_A)!;
    const b = zonas.find((z) => z.codMpio === MPIO_B)!;
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    // A tiene más impacto (más casos + críticos) → mayor índice y aparece antes en el ranking.
    expect(a.indice).toBeGreaterThan(b.indice);
    expect(zonas.findIndex((z) => z.codMpio === MPIO_A)).toBeLessThan(
      zonas.findIndex((z) => z.codMpio === MPIO_B),
    );
    // A es el máximo impacto → impactoEvento = 1 → índice = 0.5 (peso AGUDA).
    expect(a.capas.impactoEvento).toBeCloseTo(1, 6);
    expect(a.indice).toBeCloseTo(0.5, 6);
  });
});
