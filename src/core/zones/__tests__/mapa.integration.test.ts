import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { agregadoMapa } from "../mapa";

/** Integración: la agregación del mapa cuenta por zona, sin exponer PII. */
const prisma = new PrismaClient();
const DEPTO = "97";
const MPIO = "97001";

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ3" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "MAPA TEST", tipo: "MUNICIPIO", lat: 3.5, lng: -74.5 },
    update: { lat: 3.5, lng: -74.5 },
  });
  const inc = await prisma.incidente.create({ data: { nombre: "mapa test", tipo: "OTRO", fase: "AGUDA" } });
  await prisma.caso.createMany({
    data: [
      { incidenteId: inc.id, codMpio: MPIO, viaIntake: "TERCERO", baseLicitud: "INTERES_VITAL", prioridadNivel: "CRITICO" },
      { incidenteId: inc.id, codMpio: MPIO, viaIntake: "TERCERO", baseLicitud: "INTERES_VITAL", prioridadNivel: "MEDIO" },
    ],
  });
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { codMpio: MPIO } });
  await prisma.incidente.deleteMany({ where: { nombre: "mapa test" } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("agregadoMapa", () => {
  it("agrega los casos por municipio con conteo total y de críticos", async () => {
    const zonas = await agregadoMapa(prisma);
    const z = zonas.find((x) => x.codMpio === MPIO);
    expect(z).toBeTruthy();
    expect(z!.total).toBe(2);
    expect(z!.criticos).toBe(1);
    expect(z!.lat).toBe(3.5);
  });
});
