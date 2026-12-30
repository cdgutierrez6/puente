import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { crearServicioRelay } from "../servicio";
import { CUERPO_MAX, type CanalRelay, type RegistroCanales } from "../contract";
import { purgarPiiVencida } from "../../privacy/purga";
import { liberarItem } from "../../coordinacion/servicio";

const prisma = new PrismaClient();
const DEPTO = "91";
const MPIO = "91001";

let orgBasicaId: string;
let orgPendId: string;
let userBasicaId: string;
let userOtraId: string;
/** Incidentes creados por ESTE archivo: el cleanup borra solo estos, nunca por municipio. */
const incidentesCreados: string[] = [];

/** Crea un caso AUTO_REPORTE (consentimiento vigente) con un item reclamado por `orgId`. */
async function crearReclamado(orgId: string, opts: { simulacro?: boolean } = {}) {
  const inc = await prisma.incidente.create({
    data: { nombre: `relay ${Math.random()}`, tipo: "OTRO", fase: "AGUDA", esSimulacro: opts.simulacro ?? false },
  });
  incidentesCreados.push(inc.id);
  const caso = await prisma.caso.create({
    data: {
      incidenteId: inc.id,
      codMpio: MPIO,
      viaIntake: "AUTO_REPORTE",
      baseLicitud: "CONSENTIMIENTO",
      contacto: { create: { telefono: "3009998877", textoOriginal: "atrapado" } },
      consentimiento: { create: { finalidad: "coordinar", politicaVersion: "v1", otorgadoEn: new Date() } },
      items: { create: [{ categoria: "RESCATE_BUSQUEDA", urgencia: "CRITICO_VIDA", estado: "ASIGNADO" }] },
    },
    include: { items: true },
  });
  const reclamo = await prisma.reclamo.create({
    data: { itemId: caso.items[0].id, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
  });
  return { incidenteId: inc.id, casoId: caso.id, reclamoId: reclamo.id };
}

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ-RELAY" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "RELAY TEST", tipo: "MUNICIPIO" },
    update: {},
  });
  orgBasicaId = (await prisma.organizacion.create({ data: { nombre: "Org Relay Básica", nivelVerificacion: "BASICA" } })).id;
  orgPendId = (await prisma.organizacion.create({ data: { nombre: "Org Relay Pend", nivelVerificacion: "NO_VERIFICADA" } })).id;
  userBasicaId = (await prisma.user.create({ data: { nombre: "VolRelay", rol: "VOLUNTARIO", organizacionId: orgBasicaId } })).id;
  userOtraId = (await prisma.user.create({ data: { nombre: "VolOtra", rol: "VOLUNTARIO", organizacionId: orgPendId } })).id;
});

afterAll(async () => {
  // Por incidenteId (los creados aquí), no por codMpio/nombre: otro archivo que use el mismo
  // municipio no pierde sus filas y el borrado respeta las FK (casos antes que incidentes).
  await prisma.caso.deleteMany({ where: { incidenteId: { in: incidentesCreados } } });
  await prisma.incidente.deleteMany({ where: { id: { in: incidentesCreados } } });
  await prisma.user.deleteMany({ where: { id: { in: [userBasicaId, userOtraId] } } });
  await prisma.organizacion.deleteMany({ where: { id: { in: [orgBasicaId, orgPendId] } } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

// Modo piloto a propósito: estos tests ejercen cifrado/ownership con texto realista ("calle 5"), que la
// guarda anti-PII del DEMO rechazaría. La guarda se prueba en servicio.test.ts.
const svc = crearServicioRelay({ prisma, modo: "piloto" });
const usuarioBasica = () => ({ id: userBasicaId, rol: "VOLUNTARIO", organizacionId: orgBasicaId });

describe("relay — abrir hilo", () => {
  it("abre un hilo para una org aprobada y es IDEMPOTENTE (misma sesión ABIERTA)", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const a = await svc.abrirHilo({ reclamoId });
    expect(a.ok).toBe(true);
    const b = await svc.abrirHilo({ reclamoId });
    expect(b.ok).toBe(true);
    if (a.ok && b.ok) expect(b.sesionId).toBe(a.sesionId); // el índice parcial garantiza 1 ABIERTA
  });

  it("NO abre si la org está NO_VERIFICADA → ORG_NO_APROBADA", async () => {
    const { reclamoId } = await crearReclamado(orgPendId);
    const r = await svc.abrirHilo({ reclamoId });
    expect(r).toMatchObject({ ok: false, motivo: "ORG_NO_APROBADA" });
  });

  it("NO abre si el consentimiento fue revocado → CONSENTIMIENTO_RETIRADO", async () => {
    const { reclamoId, casoId } = await crearReclamado(orgBasicaId);
    await prisma.consentimiento.update({ where: { casoId }, data: { revocadoEn: new Date() } });
    const r = await svc.abrirHilo({ reclamoId });
    expect(r).toMatchObject({ ok: false, motivo: "CONSENTIMIENTO_RETIRADO" });
  });
});

describe("relay — enviar y listar", () => {
  it("org↔víctima intercambian mensajes; ambos los ven en orden", async () => {
    const { reclamoId, casoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");

    const m1 = await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "¿Dónde están?" });
    const m2 = await svc.enviarMensajeVictima({ casoId, sesionId: hilo.sesionId, cuerpo: "Segundo piso, calle 5" });
    expect(m1.ok && m2.ok).toBe(true);

    const listaOrg = await svc.listarMensajesOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica() });
    expect(listaOrg.ok).toBe(true);
    if (listaOrg.ok) {
      expect(listaOrg.mensajes.map((m) => m.emisor)).toEqual(["ORG", "VICTIMA"]);
      expect(listaOrg.mensajes[0].estadoEntrega).toBe("ENTREGADO"); // WEB = pull, entregado inmediato
    }

    const hilosVic = await svc.listarHilosVictima({ casoId });
    expect(hilosVic).toHaveLength(1);
    expect(hilosVic[0].mensajes).toHaveLength(2);

    // INVARIANTE #1 (runtime): el teléfono crudo de la víctima NUNCA aparece en el payload de la org.
    expect(JSON.stringify(listaOrg.ok && listaOrg.mensajes)).not.toContain("3009998877");
  });

  it("acepta un cuerpo de longitud EXACTA CUERPO_MAX (borde válido)", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    const r = await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "x".repeat(CUERPO_MAX) });
    expect(r.ok).toBe(true);
  });

  it("una org AJENA no puede escribir ni leer el hilo → NO_AUTORIZADO", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    const usuarioAjeno = { id: userOtraId, rol: "VOLUNTARIO", organizacionId: orgPendId };
    expect(await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioAjeno, cuerpo: "hola" })).toMatchObject({
      ok: false,
      motivo: "NO_AUTORIZADO",
    });
    expect(await svc.listarMensajesOrg({ sesionId: hilo.sesionId, usuario: usuarioAjeno })).toMatchObject({
      ok: false,
      motivo: "NO_AUTORIZADO",
    });
  });

  it("la víctima de OTRO caso no puede escribir en este hilo → NO_AUTORIZADO", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    const r = await svc.enviarMensajeVictima({ casoId: "00000000-0000-0000-0000-000000000000", sesionId: hilo.sesionId, cuerpo: "x" });
    expect(r).toMatchObject({ ok: false, motivo: "NO_AUTORIZADO" });
  });

  it("rechaza cuerpo vacío o gigante → CUERPO_INVALIDO", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    expect(await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "   " })).toMatchObject({
      ok: false,
      motivo: "CUERPO_INVALIDO",
    });
    expect(
      await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "x".repeat(2001) }),
    ).toMatchObject({ ok: false, motivo: "CUERPO_INVALIDO" });
  });

  it("tras liberar el reclamo, el hilo deja de aceptar mensajes → RECLAMO_INACTIVO", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    await prisma.reclamo.update({ where: { id: reclamoId }, data: { estado: "LIBERADO" } });
    expect(await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "sigo?" })).toMatchObject({
      ok: false,
      motivo: "RECLAMO_INACTIVO",
    });
  });
});

describe("relay — LECTURA fail-closed (blocker del juez)", () => {
  it("una org REVOCADA ya NO puede LISTAR el historial (conserva organizacionId) → ORG_NO_APROBADA", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "PII: calle 5" });
    // Degradar la org (revocada) — su usuario conserva organizacionId.
    await prisma.organizacion.update({ where: { id: orgBasicaId }, data: { nivelVerificacion: "NO_VERIFICADA" } });
    try {
      const r = await svc.listarMensajesOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica() });
      expect(r).toMatchObject({ ok: false, motivo: "ORG_NO_APROBADA" });
    } finally {
      await prisma.organizacion.update({ where: { id: orgBasicaId }, data: { nivelVerificacion: "BASICA" } });
    }
  });

  it("consentimiento EXPIRADO por tiempo (no purgado): la org no lista y la víctima no ve hilos", async () => {
    const { reclamoId, casoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    await prisma.consentimiento.update({ where: { casoId }, data: { expiraEn: new Date(Date.now() - 1000) } });
    expect(await svc.listarMensajesOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica() })).toMatchObject({
      ok: false,
      motivo: "CONSENTIMIENTO_RETIRADO",
    });
    expect(await svc.listarHilosVictima({ casoId })).toHaveLength(0);
  });

  it("consentimiento EXPIRADO bloquea abrir y enviar (víctima)", async () => {
    const { reclamoId, casoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    await prisma.consentimiento.update({ where: { casoId }, data: { expiraEn: new Date(Date.now() - 1000) } });
    expect(await svc.enviarMensajeVictima({ casoId, sesionId: hilo.sesionId, cuerpo: "hola" })).toMatchObject({
      ok: false,
      motivo: "CONSENTIMIENTO_RETIRADO",
    });
    expect(await svc.abrirHilo({ reclamoId })).toMatchObject({ ok: false, motivo: "CONSENTIMIENTO_RETIRADO" });
  });

  it("una SESIÓN expirada (expiraEn en el pasado) ya no acepta mensajes → SESION_EXPIRADA", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    await prisma.relaySession.update({ where: { id: hilo.sesionId }, data: { expiraEn: new Date(Date.now() - 1000) } });
    expect(await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "sigo?" })).toMatchObject({
      ok: false,
      motivo: "SESION_EXPIRADA",
    });
  });
});

describe("relay — ciclo de vida", () => {
  it("liberar el reclamo cierra el hilo (CERRADA)", async () => {
    const { reclamoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    await liberarItem(reclamoId, null, { usuarioId: userBasicaId, organizacionId: orgBasicaId, rol: "VOLUNTARIO" }, { prisma });
    const s = await prisma.relaySession.findUniqueOrThrow({ where: { id: hilo.sesionId } });
    expect(s.estado).toBe("CERRADA");
  });

  it("la purga de PII BORRA los mensajes del relay y EXPIRA sus sesiones", async () => {
    const { reclamoId, casoId } = await crearReclamado(orgBasicaId);
    const hilo = await svc.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    await svc.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "dato sensible: calle 5 #3" });
    // Vence el TTL de PII de ESTE caso.
    await prisma.caso.update({ where: { id: casoId }, data: { caducaPiiAt: new Date(Date.now() - 1000) } });

    // purgarPiiVencida es GLOBAL (barra todo caso vencido de la BD). Como la integración corre en
    // serie, el conteo exacto esperado es el de casos vencidos justo antes de purgar: incluye el
    // nuestro y cualquier resto previo, y ninguno más.
    const ahora = new Date();
    const vencidosAntes = await prisma.caso.count({ where: { caducaPiiAt: { lt: ahora }, piiPurgadoEn: null } });
    expect(vencidosAntes).toBeGreaterThanOrEqual(1);
    expect(await purgarPiiVencida(prisma, ahora)).toBe(vencidosAntes);
    expect(await prisma.caso.count({ where: { caducaPiiAt: { lt: ahora }, piiPurgadoEn: null } })).toBe(0);
    expect((await prisma.caso.findUniqueOrThrow({ where: { id: casoId } })).piiPurgadoEn).not.toBeNull();

    expect(await prisma.relayMessage.count({ where: { sessionId: hilo.sesionId } })).toBe(0);
    const s = await prisma.relaySession.findUniqueOrThrow({ where: { id: hilo.sesionId } });
    expect(s.estado).toBe("EXPIRADA");
    expect(await prisma.casoContacto.findUnique({ where: { casoId } })).toBeNull();
  });
});

describe("relay — SIMULACRO hard-block (do-no-harm)", () => {
  it("un canal EXTERNO nunca se invoca en un incidente SIMULACRO; el mensaje queda FALLIDO", async () => {
    const llamadas: string[] = [];
    const canalExternoFake: CanalRelay = {
      canal: "WHATSAPP",
      esExterno: true,
      entregar: async (m) => {
        llamadas.push(m.cuerpo);
        return { estado: "ENTREGADO" };
      },
    };
    const canales: RegistroCanales = { WHATSAPP: canalExternoFake };
    const svcSim = crearServicioRelay({ prisma, canales, modo: "piloto" });

    const { reclamoId } = await crearReclamado(orgBasicaId, { simulacro: true });
    const hilo = await svcSim.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error("no abrió");
    // Forzamos el canal de la sesión a WHATSAPP (externo) para ejercitar el hard-block.
    await prisma.relaySession.update({ where: { id: hilo.sesionId }, data: { canal: "WHATSAPP" } });

    const r = await svcSim.enviarMensajeOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica(), cuerpo: "MENSAJE REAL" });
    expect(r.ok).toBe(true);
    expect(llamadas).toHaveLength(0); // NUNCA se llamó al proveedor
    const msgs = await svcSim.listarMensajesOrg({ sesionId: hilo.sesionId, usuario: usuarioBasica() });
    expect(msgs.ok).toBe(true);
    if (msgs.ok) expect(msgs.mensajes[0].estadoEntrega).toBe("FALLIDO");
  });
});
