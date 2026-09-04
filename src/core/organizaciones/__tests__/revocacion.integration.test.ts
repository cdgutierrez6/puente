import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { revocarOrganizacion } from "../aprobacion";

/**
 * Revocar una org debe tener EFECTO OPERATIVO: sus reclamos ACTIVOS se liberan y el item vuelve al
 * pool (NUEVO). Cierra la clase "la revocación no cancela el trabajo previo" (hallazgo del juez).
 */
const prisma = new PrismaClient();
const DEPTO = "93";
const MPIO = "93001";
let orgId: string;
let incidenteId: string;
let itemId: string;
let reclamoId: string;

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ-REVOCA" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "REVOCA TEST", tipo: "MUNICIPIO" },
    update: {},
  });
  incidenteId = (await prisma.incidente.create({ data: { nombre: "revoca test", tipo: "OTRO", fase: "AGUDA" } })).id;
  orgId = (await prisma.organizacion.create({ data: { nombre: "Org a revocar", nivelVerificacion: "VERIFICADA_ALTA" } })).id;

  const caso = await prisma.caso.create({
    data: {
      incidenteId, codMpio: MPIO, viaIntake: "TERCERO", baseLicitud: "INTERES_VITAL",
      items: { create: [{ categoria: "AGUA_POTABLE", urgencia: "URGENTE", estado: "ASIGNADO" }] },
    },
    include: { items: true },
  });
  itemId = caso.items[0].id;
  reclamoId = (await prisma.reclamo.create({
    data: { itemId, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
  })).id;
});

afterAll(async () => {
  await prisma.reclamo.deleteMany({ where: { organizacionId: orgId } });
  await prisma.itemDeAyuda.deleteMany({ where: { id: itemId } });
  await prisma.caso.deleteMany({ where: { incidenteId } });
  await prisma.organizacion.delete({ where: { id: orgId } }).catch(() => {});
  await prisma.incidente.delete({ where: { id: incidenteId } }).catch(() => {});
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("revocarOrganizacion", () => {
  it("libera el reclamo ACTIVO de la org y devuelve el item al pool (NUEVO)", async () => {
    await revocarOrganizacion(orgId, { prisma });

    expect((await prisma.organizacion.findUniqueOrThrow({ where: { id: orgId } })).nivelVerificacion).toBe("NO_VERIFICADA");
    expect((await prisma.reclamo.findUniqueOrThrow({ where: { id: reclamoId } })).estado).toBe("LIBERADO");
    expect((await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemId } })).estado).toBe("NUEVO");
  });
});
