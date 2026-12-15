import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { crearServicioRevelacion } from "../reveal";
import { verificarCaso } from "../../coordinacion/servicio";

/**
 * Revelación contra Postgres real: lo que un doble no puede probar (atomicidad del tope bajo
 * concurrencia, que un rechazo no deja filas, el hilo abierto en la misma transacción).
 */

const prisma = new PrismaClient();
const DEPTO = "92";
const MPIO = "92001";
const UMBRAL = 15;

let orgId: string;
let userId: string;
let userCompaneroId: string;
let coordinadorId: string;
const incidentesCreados: string[] = [];

type Opciones = { via?: "AUTO_REPORTE" | "TERCERO"; incidenteId?: string };

async function crearIncidente() {
  const inc = await prisma.incidente.create({
    data: { nombre: `reveal ${Math.random()}`, tipo: "OTRO", fase: "AGUDA", esSimulacro: false },
  });
  incidentesCreados.push(inc.id);
  return inc.id;
}

/** Caso con item reclamado por la org de prueba. Devuelve lo que pide SolicitudRevelacion. */
async function crearReclamado(incidenteId: string, opts: Opciones = {}, usuarioId = userId) {
  const via = opts.via ?? "AUTO_REPORTE";
  const caso = await prisma.caso.create({
    data: {
      incidenteId,
      codMpio: MPIO,
      viaIntake: via,
      baseLicitud: via === "AUTO_REPORTE" ? "CONSENTIMIENTO" : "INTERES_VITAL",
      contacto: { create: { telefono: "3001230000", textoOriginal: "ayuda" } },
      ...(via === "AUTO_REPORTE"
        ? { consentimiento: { create: { finalidad: "coordinar", politicaVersion: "v1", otorgadoEn: new Date() } } }
        : {}),
      items: { create: [{ categoria: "RESCATE_BUSQUEDA", urgencia: "CRITICO_VIDA", estado: "ASIGNADO" }] },
    },
    include: { items: true },
  });
  const reclamo = await prisma.reclamo.create({
    data: { itemId: caso.items[0].id, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
  });
  return { casoId: caso.id, reclamoId: reclamo.id, usuarioId, organizacionId: orgId, ip: "10.0.0.9" };
}

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ-REVEAL" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "REVEAL TEST", tipo: "MUNICIPIO" },
    update: {},
  });
  orgId = (await prisma.organizacion.create({ data: { nombre: "Org Reveal", nivelVerificacion: "BASICA" } })).id;
  userId = (await prisma.user.create({ data: { nombre: "VolReveal", rol: "VOLUNTARIO", organizacionId: orgId } })).id;
  userCompaneroId = (await prisma.user.create({ data: { nombre: "VolReveal2", rol: "VOLUNTARIO", organizacionId: orgId } })).id;
  coordinadorId = (await prisma.user.create({ data: { nombre: "CoordReveal", rol: "COORDINADOR" } })).id;
});

afterAll(async () => {
  await prisma.revelacionContacto.deleteMany({ where: { organizacionId: orgId } });
  await prisma.caso.deleteMany({ where: { incidenteId: { in: incidentesCreados } } });
  await prisma.incidente.deleteMany({ where: { id: { in: incidentesCreados } } });
  await prisma.user.deleteMany({ where: { id: { in: [userId, userCompaneroId, coordinadorId] } } });
  await prisma.organizacion.deleteMany({ where: { id: orgId } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

const svc = crearServicioRevelacion({ prisma, umbralCosecha: UMBRAL });
const revelaciones = () => prisma.revelacionContacto.count({ where: { organizacionId: orgId } });

describe("verificación humana de reportes de TERCERO", () => {
  it("NO_VERIFICADO → CASO_NO_VERIFICADO, sin auditoría ni sesión; tras verificarCaso funciona", async () => {
    const incidenteId = await crearIncidente();
    const sol = await crearReclamado(incidenteId, { via: "TERCERO" });
    const antes = await revelaciones();

    expect(await svc.revelarContacto(sol)).toEqual({ ok: false, motivo: "CASO_NO_VERIFICADO" });
    expect(await revelaciones()).toBe(antes);
    expect(await prisma.relaySession.count({ where: { casoId: sol.casoId } })).toBe(0);

    await verificarCaso(sol.casoId, coordinadorId, { prisma });

    const r = await svc.revelarContacto(sol);
    expect(r).toMatchObject({ ok: true, tipo: "MEDIADO" });
    expect(await revelaciones()).toBe(antes + 1);
    expect(await prisma.relaySession.count({ where: { casoId: sol.casoId, estado: "ABIERTA" } })).toBe(1);
  });

  it("DISPUTADO también se rechaza", async () => {
    const sol = await crearReclamado(await crearIncidente(), { via: "TERCERO" });
    await prisma.caso.update({ where: { id: sol.casoId }, data: { estadoVerificacion: "DISPUTADO" } });
    expect(await svc.revelarContacto(sol)).toEqual({ ok: false, motivo: "CASO_NO_VERIFICADO" });
  });

  it("AUTO_REPORTE no verificado sigue funcionando", async () => {
    const sol = await crearReclamado(await crearIncidente(), { via: "AUTO_REPORTE" });
    expect(await svc.revelarContacto(sol)).toMatchObject({ ok: true, tipo: "MEDIADO" });
  });
});

describe("anti-cosecha atómico", () => {
  it(`${2 * UMBRAL} revelaciones en paralelo del mismo actor → exactamente ${UMBRAL} ok`, async () => {
    // Limpia el cupo de la org: los tests anteriores de este archivo ya consumieron revelaciones.
    await prisma.revelacionContacto.deleteMany({ where: { organizacionId: orgId } });
    const incidenteId = await crearIncidente();
    const solicitudes = [];
    for (let i = 0; i < 2 * UMBRAL; i++) solicitudes.push(await crearReclamado(incidenteId));

    const resultados = await Promise.all(solicitudes.map((s) => svc.revelarContacto(s)));

    const ok = resultados.filter((r) => r.ok).length;
    const congelados = resultados.filter((r) => !r.ok && r.motivo === "LIMITE_COSECHA").length;
    expect(ok).toBe(UMBRAL);
    expect(congelados).toBe(UMBRAL);
    // La fila auditada ES el cupo: no puede haber más filas que reveladas.
    expect(await revelaciones()).toBe(UMBRAL);
  }, 60_000);

  it("el cupo es de la ORG: dos cuentas de la misma org en paralelo no lo duplican", async () => {
    await prisma.revelacionContacto.deleteMany({ where: { organizacionId: orgId } });
    const incidenteId = await crearIncidente();
    const solicitudes = [];
    for (let i = 0; i < UMBRAL + 6; i++) {
      solicitudes.push(await crearReclamado(incidenteId, {}, i % 2 === 0 ? userId : userCompaneroId));
    }

    const resultados = await Promise.all(solicitudes.map((s) => svc.revelarContacto(s)));

    expect(resultados.filter((r) => r.ok).length).toBe(UMBRAL);
    expect(await revelaciones()).toBe(UMBRAL);
  }, 60_000);
});
