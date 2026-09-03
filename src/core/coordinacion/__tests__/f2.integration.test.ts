import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { reclamarItem, liberarItem, CoordinacionError } from "../servicio";
import { crearServicioRevelacion } from "../../privacy/reveal";

/** Integración de F2: reclamo (anti-doble-despacho) + revelación de contacto (deny-by-default). */
const prisma = new PrismaClient();
const DEPTO = "98";
const MPIO = "98001";

let orgAltaId: string;
let orgBasicaId: string;
let userId: string;
let casoId: string;
let itemAId: string; // para reclamo/reveal directo
let itemBId: string; // para reveal mediado

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ2" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "TEST2", tipo: "MUNICIPIO" },
    update: {},
  });
  const inc = await prisma.incidente.create({ data: { nombre: "F2 test", tipo: "OTRO", fase: "AGUDA" } });
  const orgAlta = await prisma.organizacion.create({
    data: { nombre: "Org Alta", nivelVerificacion: "VERIFICADA_ALTA" },
  });
  const orgBasica = await prisma.organizacion.create({
    data: { nombre: "Org Básica", nivelVerificacion: "BASICA" },
  });
  const user = await prisma.user.create({ data: { nombre: "Coord", rol: "COORDINADOR" } });
  orgAltaId = orgAlta.id;
  orgBasicaId = orgBasica.id;
  userId = user.id;

  const caso = await prisma.caso.create({
    data: {
      incidenteId: inc.id,
      codMpio: MPIO,
      viaIntake: "AUTO_REPORTE",
      baseLicitud: "CONSENTIMIENTO",
      resumenPublico: "agua potable",
      contacto: { create: { telefono: "3001112233", textoOriginal: "sin agua, llamar a X" } },
      items: {
        create: [
          { categoria: "AGUA_POTABLE", urgencia: "URGENTE" },
          { categoria: "ALIMENTOS", urgencia: "MODERADO" },
        ],
      },
    },
    include: { items: true },
  });
  casoId = caso.id;
  itemAId = caso.items[0].id;
  itemBId = caso.items[1].id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { codMpio: MPIO } });
  await prisma.incidente.deleteMany({ where: { nombre: "F2 test" } });
  await prisma.user.delete({ where: { id: userId } }).catch(() => {});
  await prisma.organizacion.deleteMany({ where: { id: { in: [orgAltaId, orgBasicaId] } } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("reveal — deny-by-default", () => {
  it("sin reclamo activo NO revela", async () => {
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({
      casoId,
      reclamoId: "00000000-0000-0000-0000-000000000000",
      usuarioId: userId,
      organizacionId: orgAltaId,
      ip: null,
    });
    expect(r.ok).toBe(false);
  });
});

describe("reclamo — anti doble despacho", () => {
  it("reclama y marca el item ASIGNADO; un 2º reclamo es rechazado", async () => {
    const { reclamoId } = await reclamarItem(
      { itemId: itemAId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userId },
      { prisma },
    );
    expect(reclamoId).toBeTruthy();
    const item = await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemAId } });
    expect(item.estado).toBe("ASIGNADO");

    await expect(
      reclamarItem(
        { itemId: itemAId, reclamantePor: "ORGANIZACION", organizacionId: orgBasicaId },
        { prisma },
      ),
    ).rejects.toBeInstanceOf(CoordinacionError);
  });

  it("con el reclamo activo, una org VERIFICADA_ALTA obtiene contacto DIRECTO y se audita", async () => {
    const reclamo = await prisma.reclamo.findFirstOrThrow({
      where: { itemId: itemAId, estado: "ACTIVO" },
    });
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({
      casoId,
      reclamoId: reclamo.id,
      usuarioId: userId,
      organizacionId: orgAltaId,
      ip: "1.2.3.4",
    });
    expect(r.ok).toBe(true);
    if (r.ok && r.tipo === "DIRECTO") expect(r.telefono).toBe("3001112233");
    else throw new Error("esperaba DIRECTO");

    const audit = await prisma.revelacionContacto.findMany({ where: { casoId } });
    expect(audit.length).toBeGreaterThan(0);
  });

  it("liberar devuelve el item al pool (NUEVO)", async () => {
    const reclamo = await prisma.reclamo.findFirstOrThrow({
      where: { itemId: itemAId, estado: "ACTIVO" },
    });
    await liberarItem(reclamo.id, "no alcanzamos a cubrirlo", { prisma });
    const item = await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemAId } });
    expect(item.estado).toBe("NUEVO");
  });

  it("una org BASICA obtiene contacto MEDIADO (no el teléfono crudo)", async () => {
    const { reclamoId } = await reclamarItem(
      { itemId: itemBId, reclamantePor: "ORGANIZACION", organizacionId: orgBasicaId, usuarioId: userId },
      { prisma },
    );
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({
      casoId,
      reclamoId,
      usuarioId: userId,
      organizacionId: orgBasicaId,
      ip: null,
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.tipo).toBe("MEDIADO");
  });
});
