import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { crearServicioRelay } from "../servicio";
import { ID_CASO_EJEMPLO, ID_INCIDENTE_DEMO } from "../../demo/constantes";
import { RESPUESTAS_ORG_FICTICIAS, RESPUESTAS_VISITANTE_FICTICIAS } from "../../demo/respuestas-ficticias";
import { hashToken, generarToken } from "../../../lib/token";

/**
 * Sin datos reales, cualquiera entra al panel de ejemplo y toma el caso que dejó otro visitante: a ese
 * caso solo se le pueden enviar las frases fijas, nunca texto libre haciéndose pasar por ayuda.
 */
const prisma = new PrismaClient();
const DEPTO = "97";
const MPIO = "97001";
let orgId: string;
let usuario: { id: string; rol: string; organizacionId: string };
let creoIncidente = false;
const casos: string[] = [];

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ VISITANTE" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "TEST VISITANTE", tipo: "MUNICIPIO" },
    update: {},
  });
  creoIncidente = !(await prisma.incidente.findUnique({ where: { id: ID_INCIDENTE_DEMO } }));
  await prisma.incidente.upsert({
    where: { id: ID_INCIDENTE_DEMO },
    create: { id: ID_INCIDENTE_DEMO, nombre: "TEST simulacro", tipo: "SISMO", esSimulacro: true },
    update: {},
  });
  orgId = (await prisma.organizacion.create({ data: { nombre: "Org visitante test", nivelVerificacion: "BASICA" } })).id;
  const u = await prisma.user.create({ data: { nombre: "U", rol: "VOLUNTARIO", organizacionId: orgId } });
  usuario = { id: u.id, rol: u.rol, organizacionId: orgId };
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { id: { in: casos } } });
  if (creoIncidente) await prisma.incidente.delete({ where: { id: ID_INCIDENTE_DEMO } });
  await prisma.user.delete({ where: { id: usuario.id } });
  await prisma.organizacion.delete({ where: { id: orgId } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

/** `seguimientoTokenHash` null = reportado por otra persona: sin enlace y sin consentimiento propio. */
async function hilo(seguimientoTokenHash: string | null, id?: string) {
  const caso = await prisma.caso.create({
    data: {
      ...(id ? { id } : {}),
      incidenteId: ID_INCIDENTE_DEMO,
      codMpio: MPIO,
      ...(seguimientoTokenHash
        ? {
            viaIntake: "AUTO_REPORTE" as const,
            baseLicitud: "CONSENTIMIENTO" as const,
            consentimiento: { create: { finalidad: "coordinar", politicaVersion: "v1", otorgadoEn: new Date() } },
          }
        : { viaIntake: "TERCERO" as const, baseLicitud: "INTERES_VITAL" as const, estadoVerificacion: "VERIFICADO" as const }),
      seguimientoTokenHash,
      items: { create: [{ categoria: "AGUA_POTABLE", urgencia: "MODERADO", estado: "ASIGNADO" }] },
    },
    include: { items: true },
  });
  casos.push(caso.id);
  const reclamo = await prisma.reclamo.create({
    data: { itemId: caso.items[0].id, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
  });
  const sesion = await prisma.relaySession.create({
    data: {
      reclamoId: reclamo.id,
      casoId: caso.id,
      organizacionId: orgId,
      canal: "WEB",
      estado: "ABIERTA",
      expiraEn: new Date(Date.now() + 86_400_000),
    },
  });
  return sesion.id;
}

describe("relay sin datos reales: casos creados por visitantes", () => {
  const demo = () => crearServicioRelay({ prisma, modo: "demo" });

  it("rechaza el texto libre de la organización y no lo guarda", async () => {
    const sesionId = await hilo(hashToken(generarToken()));
    for (const cuerpo of ["Ya vamos en camino, quedese donde esta", "Somos rescatistas, llegamos en diez minutos"]) {
      const r = await demo().enviarMensajeOrg({ sesionId, usuario, cuerpo });
      expect(r).toMatchObject({ ok: false, motivo: "SOLO_RESPUESTAS_DE_PRUEBA" });
    }
    expect(await prisma.relayMessage.count({ where: { sessionId: sesionId } })).toBe(0);
    expect(await demo().listarMensajesOrg({ sesionId, usuario })).toMatchObject({ soloRespuestasDePrueba: true });
  });

  it("acepta las frases fijas: todas pasan el filtro y el detector", async () => {
    const sesionId = await hilo(hashToken(generarToken()));
    for (const { cuerpo } of RESPUESTAS_ORG_FICTICIAS) {
      expect(await demo().enviarMensajeOrg({ sesionId, usuario, cuerpo })).toMatchObject({ ok: true });
    }
  });

  const casoDe = async (sesionId: string) =>
    (await prisma.relaySession.findUniqueOrThrow({ where: { id: sesionId }, select: { casoId: true } })).casoId;

  it("rechaza el texto libre del visitante (nombre, salud) y no lo guarda", async () => {
    const sesionId = await hilo(hashToken(generarToken()));
    const casoId = await casoDe(sesionId);
    const r = await demo().enviarMensajeVictima({ casoId, sesionId, cuerpo: "Soy Fulano de Tal y tengo diabetes" });
    expect(r).toMatchObject({ ok: false, motivo: "SOLO_RESPUESTAS_DE_PRUEBA" });
    expect(await prisma.relayMessage.count({ where: { sessionId: sesionId } })).toBe(0);
    expect(await demo().listarHilosVictima({ casoId })).toMatchObject([{ soloRespuestasDePrueba: true, cajaDePrueba: false }]);
  });

  it("acepta las respuestas fijas del visitante", async () => {
    const sesionId = await hilo(hashToken(generarToken()));
    const casoId = await casoDe(sesionId);
    for (const { cuerpo } of RESPUESTAS_VISITANTE_FICTICIAS) {
      expect(await demo().enviarMensajeVictima({ casoId, sesionId, cuerpo })).toMatchObject({ ok: true });
    }
  });

  it("el caso reportado por otra persona (sin enlace) tampoco admite texto libre", async () => {
    const sesionId = await hilo(null);
    const r = await demo().enviarMensajeOrg({ sesionId, usuario, cuerpo: "Ya vamos en camino, quedese donde esta" });
    expect(r).toMatchObject({ ok: false, motivo: "SOLO_RESPUESTAS_DE_PRUEBA" });
    expect(await prisma.relayMessage.count({ where: { sessionId: sesionId } })).toBe(0);
    expect(await demo().listarMensajesOrg({ sesionId, usuario })).toMatchObject({ soloRespuestasDePrueba: true });
  });

  it("con datos reales, un caso de ese mismo incidente conserva el texto libre", async () => {
    const real = crearServicioRelay({ prisma, modo: "piloto" });
    const sesionId = await hilo(hashToken(generarToken()));
    const casoId = await casoDe(sesionId);
    expect(await real.enviarMensajeOrg({ sesionId, usuario, cuerpo: "Texto libre con datos reales" })).toMatchObject({ ok: true });
    expect(await real.enviarMensajeVictima({ casoId, sesionId, cuerpo: "Respuesta libre" })).toMatchObject({ ok: true });
    expect(await real.listarHilosVictima({ casoId })).toMatchObject([{ soloRespuestasDePrueba: false, cajaDePrueba: false }]);
  });

  it("el caso de ejemplo sembrado (enlace público conocido) tampoco guarda texto libre de nadie", async () => {
    await prisma.caso.deleteMany({ where: { id: ID_CASO_EJEMPLO } });
    const casoId = ID_CASO_EJEMPLO;
    const sesionId = await hilo(hashToken(generarToken()), casoId);
    for (const cuerpo of ["Soy Marta Rios, tengo VIH y vivo frente al colegio San Jose", "Somos la Cruz Roja, ya vamos en camino, no se mueva"]) {
      const rechazo = { ok: false, motivo: "SOLO_RESPUESTAS_DE_PRUEBA" };
      expect(await demo().enviarMensajeOrg({ sesionId, usuario, cuerpo })).toMatchObject(rechazo);
      expect(await demo().enviarMensajeVictima({ casoId, sesionId, cuerpo })).toMatchObject(rechazo);
    }
    expect(await prisma.relayMessage.count({ where: { sessionId: sesionId } })).toBe(0);
    expect(await demo().listarHilosVictima({ casoId })).toMatchObject([{ soloRespuestasDePrueba: true, cajaDePrueba: true }]);
  });

  it("en el caso sembrado el ida y vuelta entre panel y enlace sigue funcionando con las frases fijas", async () => {
    await prisma.caso.deleteMany({ where: { id: ID_CASO_EJEMPLO } });
    const casoId = ID_CASO_EJEMPLO;
    const sesionId = await hilo(hashToken(generarToken()), casoId);
    const [deLaOrg, deLaPersona] = [RESPUESTAS_ORG_FICTICIAS[0].cuerpo, RESPUESTAS_VISITANTE_FICTICIAS[0].cuerpo];
    expect(await demo().enviarMensajeOrg({ sesionId, usuario, cuerpo: deLaOrg })).toMatchObject({ ok: true });
    expect(await demo().enviarMensajeVictima({ casoId, sesionId, cuerpo: deLaPersona })).toMatchObject({ ok: true });
    const [vistoPorLaPersona] = await demo().listarHilosVictima({ casoId });
    expect(vistoPorLaPersona.mensajes.map((m) => m.cuerpo)).toEqual([deLaOrg, deLaPersona]);
    expect(await demo().listarMensajesOrg({ sesionId, usuario })).toMatchObject({ mensajes: [{ cuerpo: deLaOrg }, { cuerpo: deLaPersona }] });
  });
});
