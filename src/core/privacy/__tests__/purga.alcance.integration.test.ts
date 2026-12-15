import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { purgarPiiVencida } from "../purga";

/** `purgarPiiVencida` con alcance: solo toca lo acotado; sin alcance el comportamiento es el de siempre. */
const prisma = new PrismaClient();
const DEPTO = "92";
const MPIO = "92002";
const incidentes: string[] = [];

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ-ALC" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "ALCANCE", tipo: "MUNICIPIO" },
    update: {},
  });
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { incidenteId: { in: incidentes } } });
  await prisma.incidente.deleteMany({ where: { id: { in: incidentes } } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

async function incidenteConVencidos(n: number) {
  const inc = await prisma.incidente.create({ data: { nombre: `alcance ${Math.random()}`, tipo: "OTRO", fase: "AGUDA" } });
  incidentes.push(inc.id);
  const ids: string[] = [];
  for (let i = 0; i < n; i++) {
    const c = await prisma.caso.create({
      data: {
        incidenteId: inc.id,
        codMpio: MPIO,
        viaIntake: "AUTO_REPORTE",
        baseLicitud: "CONSENTIMIENTO",
        caducaPiiAt: new Date(Date.now() - 1000 * (i + 1)),
        contacto: { create: { telefono: "3000000002" } },
      },
      select: { id: true },
    });
    ids.push(c.id);
  }
  return { incidenteId: inc.id, ids };
}

const purgado = async (id: string) => (await prisma.caso.findUniqueOrThrow({ where: { id } })).piiPurgadoEn !== null;

describe("purgarPiiVencida con alcance", () => {
  it("por incidenteId solo purga ese incidente", async () => {
    const a = await incidenteConVencidos(2);
    const b = await incidenteConVencidos(2);
    expect(await purgarPiiVencida(prisma, new Date(), { incidenteId: a.incidenteId })).toBe(2);
    expect(await Promise.all(a.ids.map(purgado))).toEqual([true, true]);
    expect(await Promise.all(b.ids.map(purgado))).toEqual([false, false]);
  });

  it("por casoIds solo purga esos casos", async () => {
    const { ids } = await incidenteConVencidos(3);
    expect(await purgarPiiVencida(prisma, new Date(), { casoIds: [ids[0]] })).toBe(1);
    expect(await Promise.all(ids.map(purgado))).toEqual([true, false, false]);
  });

  it("limite acota el lote y purga primero los más antiguos", async () => {
    const { incidenteId, ids } = await incidenteConVencidos(3); // ids[2] es el más antiguo
    expect(await purgarPiiVencida(prisma, new Date(), { incidenteId, limite: 2 })).toBe(2);
    expect(await Promise.all(ids.map(purgado))).toEqual([false, true, true]);
    // Segunda llamada: idempotente, recoge el resto
    expect(await purgarPiiVencida(prisma, new Date(), { incidenteId, limite: 2 })).toBe(1);
    expect(await purgarPiiVencida(prisma, new Date(), { incidenteId, limite: 2 })).toBe(0);
  });

  it("sin alcance conserva el comportamiento: barre todo lo vencido", async () => {
    const { ids } = await incidenteConVencidos(2);
    await purgarPiiVencida(prisma);
    expect(await Promise.all(ids.map(purgado))).toEqual([true, true]);
  });
});
