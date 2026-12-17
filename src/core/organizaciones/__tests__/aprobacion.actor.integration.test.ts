import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { aprobarOrganizacion, revocarOrganizacion, AprobacionError } from "../aprobacion";

const prisma = new PrismaClient();
let orgId: string;
let otraOrgId: string;
let coordinadorId: string;
let miembroId: string;
const AHORA = new Date("2026-12-15T12:00:00Z");

const org = () => prisma.organizacion.findUniqueOrThrow({ where: { id: orgId } });

beforeAll(async () => {
  orgId = (await prisma.organizacion.create({ data: { nombre: "Org actor test", nivelVerificacion: "NO_VERIFICADA" } })).id;
  otraOrgId = (await prisma.organizacion.create({ data: { nombre: "Org actor otra", nivelVerificacion: "BASICA" } })).id;
  coordinadorId = (await prisma.user.create({ data: { nombre: "Coord actor", rol: "COORDINADOR" } })).id;
  miembroId = (await prisma.user.create({ data: { nombre: "Miembro actor", rol: "COORDINADOR", organizacionId: orgId } })).id;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: { in: [coordinadorId, miembroId] } } });
  await prisma.organizacion.deleteMany({ where: { id: { in: [orgId, otraOrgId] } } });
  await prisma.$disconnect();
});

describe("aprobarOrganizacion / revocarOrganizacion — actor", () => {
  it("sin actorId se comporta como antes (compatibilidad) y el autor queda en null", async () => {
    await aprobarOrganizacion(orgId, "BASICA", { prisma, ahora: AHORA });
    expect(await org()).toMatchObject({ nivelVerificacion: "BASICA", aprobadoPorId: null, aprobadoEn: AHORA });
    await revocarOrganizacion(orgId, { prisma, ahora: AHORA });
    expect(await org()).toMatchObject({ nivelVerificacion: "NO_VERIFICADA", revocadoPorId: null, revocadoEn: AHORA });
  });

  it("registra quién aprobó y cuándo", async () => {
    await aprobarOrganizacion(orgId, "VERIFICADA_ALTA", { prisma, ahora: AHORA, actorId: coordinadorId });
    expect(await org()).toMatchObject({ nivelVerificacion: "VERIFICADA_ALTA", aprobadoPorId: coordinadorId, aprobadoEn: AHORA });
  });

  it("registra quién revocó y cuándo", async () => {
    await revocarOrganizacion(orgId, { prisma, ahora: AHORA, actorId: coordinadorId });
    expect(await org()).toMatchObject({ nivelVerificacion: "NO_VERIFICADA", revocadoPorId: coordinadorId, revocadoEn: AHORA });
  });

  it("un miembro de la propia org NO puede aprobarla (aunque sea coordinador) y nada cambia", async () => {
    const antes = await org();
    const intento = aprobarOrganizacion(orgId, "BASICA", { prisma, actorId: miembroId });
    await expect(intento).rejects.toBeInstanceOf(AprobacionError);
    await expect(intento).rejects.toMatchObject({ motivo: "AUTO_APROBACION" });
    expect(await org()).toEqual(antes);
  });

  it("un miembro de otra org SÍ puede aprobar", async () => {
    const miembroDeOtra = (await prisma.user.create({ data: { nombre: "Otra", rol: "COORDINADOR", organizacionId: otraOrgId } })).id;
    try {
      await aprobarOrganizacion(orgId, "BASICA", { prisma, actorId: miembroDeOtra });
      expect(await org()).toMatchObject({ nivelVerificacion: "BASICA", aprobadoPorId: miembroDeOtra });
    } finally {
      await prisma.organizacion.update({ where: { id: orgId }, data: { aprobadoPorId: null } });
      await prisma.user.delete({ where: { id: miembroDeOtra } });
    }
  });

  it("un actor inexistente falla cerrado (ACTOR_NO_ENCONTRADO), no aprueba", async () => {
    await prisma.organizacion.update({ where: { id: orgId }, data: { nivelVerificacion: "NO_VERIFICADA" } });
    await expect(
      aprobarOrganizacion(orgId, "BASICA", { prisma, actorId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ motivo: "ACTOR_NO_ENCONTRADO" });
    expect((await org()).nivelVerificacion).toBe("NO_VERIFICADA");
  });
});
