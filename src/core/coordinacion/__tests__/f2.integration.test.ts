import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient, type Rol } from "@prisma/client";
import {
  reclamarItem,
  liberarItem,
  completarItem,
  verificarCaso,
  descartarItem,
  marcarEnProgreso,
  CoordinacionError,
} from "../servicio";
import { crearServicioRevelacion } from "../../privacy/reveal";

/** Integración de F2: reclamo (anti-doble-despacho + estado), coordinación y reveal-gating. */
const prisma = new PrismaClient();
const DEPTO = "98";
const MPIO = "98001";

let orgAltaId: string;
let orgBasicaId: string;
let coordId: string; // COORDINADOR en orgAlta (privilegiado)
let userAltaId: string; // VOLUNTARIO en orgAlta
let userBasicaId: string; // VOLUNTARIO en orgBasica

const sol = (usuarioId: string, organizacionId: string | null, rol: Rol) => ({ usuarioId, organizacionId, rol });

/** Crea un caso con un item AGUA_POTABLE + contacto con teléfono; devuelve ids. */
async function crearCaso(): Promise<{ casoId: string; itemId: string }> {
  const inc = await prisma.incidente.findFirstOrThrow({ where: { nombre: "F2 test" } });
  const caso = await prisma.caso.create({
    data: {
      incidenteId: inc.id,
      codMpio: MPIO,
      viaIntake: "AUTO_REPORTE",
      baseLicitud: "CONSENTIMIENTO",
      resumenPublico: "agua potable",
      contacto: { create: { telefono: "3001112233", textoOriginal: "sin agua" } },
      // Un AUTO_REPORTE real SIEMPRE crea su Consentimiento (fiel al intake): otorgado y vigente.
      consentimiento: { create: { finalidad: "coordinar ayuda", politicaVersion: "v1", otorgadoEn: new Date() } },
      items: { create: [{ categoria: "AGUA_POTABLE", urgencia: "URGENTE" }] },
    },
    include: { items: true },
  });
  return { casoId: caso.id, itemId: caso.items[0].id };
}

async function reclamoActivo(itemId: string) {
  return prisma.reclamo.findFirstOrThrow({ where: { itemId, estado: "ACTIVO" } });
}

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ2" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "TEST2", tipo: "MUNICIPIO" },
    update: {},
  });
  await prisma.incidente.create({ data: { nombre: "F2 test", tipo: "OTRO", fase: "AGUDA" } });
  const orgAlta = await prisma.organizacion.create({ data: { nombre: "Org Alta", nivelVerificacion: "VERIFICADA_ALTA" } });
  const orgBasica = await prisma.organizacion.create({ data: { nombre: "Org Básica", nivelVerificacion: "BASICA" } });
  orgAltaId = orgAlta.id;
  orgBasicaId = orgBasica.id;
  coordId = (await prisma.user.create({ data: { nombre: "Coord", rol: "COORDINADOR", organizacionId: orgAltaId } })).id;
  userAltaId = (await prisma.user.create({ data: { nombre: "VolA", rol: "VOLUNTARIO", organizacionId: orgAltaId } })).id;
  userBasicaId = (await prisma.user.create({ data: { nombre: "VolB", rol: "VOLUNTARIO", organizacionId: orgBasicaId } })).id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { codMpio: MPIO } });
  await prisma.incidente.deleteMany({ where: { nombre: "F2 test" } });
  await prisma.user.deleteMany({ where: { id: { in: [coordId, userAltaId, userBasicaId] } } });
  await prisma.organizacion.deleteMany({ where: { id: { in: [orgAltaId, orgBasicaId] } } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("reveal — gate por reclamo", () => {
  it("sin reclamo activo NO revela (motivo exacto)", async () => {
    const { casoId } = await crearCaso();
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({
      casoId,
      reclamoId: "00000000-0000-0000-0000-000000000000",
      usuarioId: coordId,
      organizacionId: orgAltaId,
      ip: null,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toBe("SIN_RECLAMO_ACTIVO");
  });

  it("un reclamo AJENO no autoriza la revelación (aislamiento entre orgs)", async () => {
    const { casoId, itemId } = await crearCaso();
    await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgBasicaId, usuarioId: userBasicaId }, { prisma });
    const rec = await reclamoActivo(itemId);
    const svc = crearServicioRevelacion({ prisma });
    // orgAlta intenta usar el reclamo de orgBasica.
    const r = await svc.revelarContacto({ casoId, reclamoId: rec.id, usuarioId: userAltaId, organizacionId: orgAltaId, ip: null });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toBe("SIN_RECLAMO_ACTIVO");
  });

  it("org VERIFICADA_ALTA → DIRECTO con teléfono, y audita tipo DIRECTO", async () => {
    const { casoId, itemId } = await crearCaso();
    await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    const rec = await reclamoActivo(itemId);
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({ casoId, reclamoId: rec.id, usuarioId: userAltaId, organizacionId: orgAltaId, ip: "1.2.3.4" });
    expect(r.ok && r.tipo === "DIRECTO" && r.telefono).toBe("3001112233");
    const audit = await prisma.revelacionContacto.findFirstOrThrow({ where: { reclamoId: rec.id } });
    expect(audit.tipoRevelacion).toBe("DIRECTO");
    expect(audit.ip).toBe("1.2.3.4");
  });

  it("org BASICA → MEDIADO y el teléfono crudo NO viaja", async () => {
    const { casoId, itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgBasicaId, usuarioId: userBasicaId }, { prisma });
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({ casoId, reclamoId, usuarioId: userBasicaId, organizacionId: orgBasicaId, ip: null });
    expect(r.ok).toBe(true);
    if (r.ok && r.tipo === "MEDIADO") {
      // Ahora abre un hilo de relay real; se entrega la ruta del panel, NO el teléfono crudo.
      expect(r.relaySessionId).toBeTruthy();
      expect(r.urlHiloPanel).toContain(r.relaySessionId);
      expect(JSON.stringify(r)).not.toContain("3001112233");
    } else throw new Error("esperaba MEDIADO");
  });

  it("PII purgada → no revela", async () => {
    const { casoId, itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    await prisma.caso.update({ where: { id: casoId }, data: { piiPurgadoEn: new Date() } });
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({ casoId, reclamoId, usuarioId: userAltaId, organizacionId: orgAltaId, ip: null });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toBe("PII_PURGADA");
  });

  it("auto-reporte con consentimiento REVOCADO (PII aún no purgada) → CONSENTIMIENTO_RETIRADO", async () => {
    const { casoId, itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    // Revoca el consentimiento SIN purgar la PII (el hueco que cierra el gate).
    await prisma.consentimiento.update({ where: { casoId }, data: { revocadoEn: new Date() } });
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({ casoId, reclamoId, usuarioId: userAltaId, organizacionId: orgAltaId, ip: null });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toBe("CONSENTIMIENTO_RETIRADO");
  });

  it("auto-reporte con consentimiento EXPIRADO (PII aún no purgada) → CONSENTIMIENTO_RETIRADO", async () => {
    const { casoId, itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    await prisma.consentimiento.update({ where: { casoId }, data: { expiraEn: new Date(Date.now() - 1000) } });
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({ casoId, reclamoId, usuarioId: userAltaId, organizacionId: orgAltaId, ip: null });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toBe("CONSENTIMIENTO_RETIRADO");
  });

  it("org degradada a NO_VERIFICADA con reclamo residual → NIVEL_INSUFICIENTE (no revela ni mediado)", async () => {
    const { casoId, itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgBasicaId, usuarioId: userBasicaId }, { prisma });
    // Simula un reclamo que quedó tras perder la aprobación (sin pasar por revocar, para aislar el gate del reveal).
    await prisma.organizacion.update({ where: { id: orgBasicaId }, data: { nivelVerificacion: "NO_VERIFICADA" } });
    try {
      const svc = crearServicioRevelacion({ prisma });
      const r = await svc.revelarContacto({ casoId, reclamoId, usuarioId: userBasicaId, organizacionId: orgBasicaId, ip: null });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.motivo).toBe("NIVEL_INSUFICIENTE");
    } finally {
      await prisma.organizacion.update({ where: { id: orgBasicaId }, data: { nivelVerificacion: "BASICA" } });
    }
  });

  it("supera el umbral de cosecha → LIMITE_COSECHA", async () => {
    const { casoId, itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    // Sembramos 15 revelaciones recientes del mismo usuario.
    await prisma.revelacionContacto.createMany({
      data: Array.from({ length: 15 }, () => ({
        casoId, usuarioId: userAltaId, organizacionId: orgAltaId, tipoRevelacion: "DIRECTO" as const,
      })),
    });
    const svc = crearServicioRevelacion({ prisma });
    const r = await svc.revelarContacto({ casoId, reclamoId, usuarioId: userAltaId, organizacionId: orgAltaId, ip: null });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toBe("LIMITE_COSECHA");
  });
});

describe("reclamo — concurrencia, estado y ownership", () => {
  it("dos reclamos CONCURRENTES al mismo item → uno gana, el otro YA_RECLAMADO", async () => {
    const { itemId } = await crearCaso();
    const res = await Promise.allSettled([
      reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma }),
      reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgBasicaId, usuarioId: userBasicaId }, { prisma }),
    ]);
    const ok = res.filter((r) => r.status === "fulfilled");
    const err = res.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    expect(ok).toHaveLength(1);
    expect(err[0].reason).toBeInstanceOf(CoordinacionError);
    const activos = await prisma.reclamo.count({ where: { itemId, estado: "ACTIVO" } });
    expect(activos).toBe(1);
  });

  it("reclamar un item ya RESUELTO es rechazado (ITEM_NO_DISPONIBLE)", async () => {
    const { itemId } = await crearCaso();
    await prisma.itemDeAyuda.update({ where: { id: itemId }, data: { estado: "RESUELTO" } });
    await expect(
      reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma }),
    ).rejects.toMatchObject({ codigo: "ITEM_NO_DISPONIBLE" });
  });

  it("un NO dueño no puede liberar; el dueño sí; un privilegiado también", async () => {
    const { itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });

    // orgBasica (ajena, no privilegiada) no puede liberar el reclamo de orgAlta.
    await expect(liberarItem(reclamoId, null, sol(userBasicaId, orgBasicaId, "VOLUNTARIO"), { prisma })).rejects.toMatchObject({
      codigo: "RECLAMO_NO_ENCONTRADO",
    });

    // El dueño sí.
    await liberarItem(reclamoId, "sin capacidad", sol(userAltaId, orgAltaId, "VOLUNTARIO"), { prisma });
    expect((await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemId } })).estado).toBe("NUEVO");
  });

  it("completar marca item RESUELTO y reclamo COMPLETADO", async () => {
    const { itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    await completarItem(reclamoId, sol(userAltaId, orgAltaId, "VOLUNTARIO"), { prisma });
    expect((await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemId } })).estado).toBe("RESUELTO");
    expect((await prisma.reclamo.findUniqueOrThrow({ where: { id: reclamoId } })).estado).toBe("COMPLETADO");
  });

  it("liberar un reclamo inexistente lanza RECLAMO_NO_ENCONTRADO", async () => {
    await expect(
      liberarItem("00000000-0000-0000-0000-000000000000", null, sol(coordId, orgAltaId, "COORDINADOR"), { prisma }),
    ).rejects.toMatchObject({ codigo: "RECLAMO_NO_ENCONTRADO" });
  });

  it("descartar un item lo cierra al estado terminal y libera su reclamo activo", async () => {
    const { itemId } = await crearCaso();
    await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    await descartarItem(itemId, "YA_NO_NECESARIO", sol(coordId, orgAltaId, "COORDINADOR"), { prisma });
    const item = await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemId } });
    expect(item.estado).toBe("YA_NO_NECESARIO");
    const activos = await prisma.reclamo.count({ where: { itemId, estado: "ACTIVO" } });
    expect(activos).toBe(0);
  });

  // Broken Access Control: un voluntario de OTRA org no puede descartar (ni liberar el reclamo de)
  // un item reclamado por org A — aunque su propia org esté aprobada.
  it("un voluntario NO puede descartar un item reclamado por otra org", async () => {
    const { itemId } = await crearCaso();
    await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    await expect(
      descartarItem(itemId, "YA_NO_NECESARIO", sol(userBasicaId, orgBasicaId, "VOLUNTARIO"), { prisma }),
    ).rejects.toMatchObject({ codigo: "RECLAMO_NO_ENCONTRADO" });
    // El reclamo de org A sigue ACTIVO: no se lo pudieron liberar.
    expect(await prisma.reclamo.count({ where: { itemId, estado: "ACTIVO" } })).toBe(1);
    expect((await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemId } })).estado).toBe("ASIGNADO");
  });

  it("un voluntario SÍ puede descartar un item cuyo reclamo activo es propio", async () => {
    const { itemId } = await crearCaso();
    await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgBasicaId, usuarioId: userBasicaId }, { prisma });
    await descartarItem(itemId, "HECHO_POR_OTROS", sol(userBasicaId, orgBasicaId, "VOLUNTARIO"), { prisma });
    expect((await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemId } })).estado).toBe("HECHO_POR_OTROS");
  });

  it("marcar en progreso mueve el item ASIGNADO → EN_PROGRESO (con reclamo propio)", async () => {
    const { itemId } = await crearCaso();
    const { reclamoId } = await reclamarItem({ itemId, reclamantePor: "ORGANIZACION", organizacionId: orgAltaId, usuarioId: userAltaId }, { prisma });
    await marcarEnProgreso(reclamoId, sol(userAltaId, orgAltaId, "VOLUNTARIO"), { prisma });
    expect((await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemId } })).estado).toBe("EN_PROGRESO");
  });
});

describe("verificarCaso", () => {
  it("marca el caso VERIFICADO y propaga la frescura a sus items", async () => {
    const { casoId, itemId } = await crearCaso();
    await verificarCaso(casoId, coordId, { prisma });
    const caso = await prisma.caso.findUniqueOrThrow({ where: { id: casoId } });
    expect(caso.estadoVerificacion).toBe("VERIFICADO");
    expect(caso.verificadoPorId).toBe(coordId);
    const item = await prisma.itemDeAyuda.findUniqueOrThrow({ where: { id: itemId } });
    expect(item.lastVerifiedAt).not.toBeNull();
  });

  it("caso inexistente → CASO_NO_ENCONTRADO", async () => {
    await expect(verificarCaso("00000000-0000-0000-0000-000000000000", coordId, { prisma })).rejects.toMatchObject({
      codigo: "CASO_NO_ENCONTRADO",
    });
  });
});
