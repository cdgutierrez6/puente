import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { agregadoMapa, K_ANONIMATO } from "../mapa";

/** Integración: agregación por zona con PISO DE K-ANONIMATO (celdas pequeñas suprimidas). */
const prisma = new PrismaClient();
const DEPTO = "97";
const MPIO_GRANDE = "97001"; // >= K casos → aparece
const MPIO_CHICO = "97002"; // < K casos → suprimido

let incidenteId: string;

async function sembrarCasos(codMpio: string, n: number, criticos: number) {
  const data = Array.from({ length: n }, (_, i) => ({
    incidenteId,
    codMpio,
    viaIntake: "TERCERO" as const,
    baseLicitud: "INTERES_VITAL" as const,
    prioridadNivel: (i < criticos ? "CRITICO" : "MEDIO") as "CRITICO" | "MEDIO",
  }));
  await prisma.caso.createMany({ data });
}

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ3" }, update: {} });
  for (const cod of [MPIO_GRANDE, MPIO_CHICO]) {
    await prisma.municipio.upsert({
      where: { codDane: cod },
      create: { codDane: cod, codDepto: DEPTO, nombre: `MAPA ${cod}`, tipo: "MUNICIPIO", lat: 3.5, lng: -74.5 },
      update: { lat: 3.5, lng: -74.5 },
    });
  }
  incidenteId = (await prisma.incidente.create({ data: { nombre: "mapa test", tipo: "OTRO", fase: "AGUDA" } })).id;
  await sembrarCasos(MPIO_GRANDE, K_ANONIMATO, 2); // exactamente K → aparece
  await sembrarCasos(MPIO_CHICO, K_ANONIMATO - 1, 1); // < K → suprimido
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { codMpio: { in: [MPIO_GRANDE, MPIO_CHICO] } } });
  await prisma.incidente.deleteMany({ where: { nombre: "mapa test" } });
  await prisma.municipio.deleteMany({ where: { codDane: { in: [MPIO_GRANDE, MPIO_CHICO] } } });
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("agregadoMapa — k-anonimato", () => {
  it("publica la zona con >= K casos (total y críticos correctos)", async () => {
    const zonas = await agregadoMapa(prisma);
    const grande = zonas.find((z) => z.codMpio === MPIO_GRANDE);
    expect(grande).toBeTruthy();
    expect(grande!.total).toBe(K_ANONIMATO);
    expect(grande!.criticos).toBe(2);
  });

  it("SUPRIME la zona con < K casos (anti re-identificación)", async () => {
    const zonas = await agregadoMapa(prisma);
    expect(zonas.find((z) => z.codMpio === MPIO_CHICO)).toBeUndefined();
  });

  it("INVARIANTE: ninguna celda publicada tiene total < K", async () => {
    const zonas = await agregadoMapa(prisma);
    expect(zonas.every((z) => z.total >= K_ANONIMATO)).toBe(true);
  });
});
