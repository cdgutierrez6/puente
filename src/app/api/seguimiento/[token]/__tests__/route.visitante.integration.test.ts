import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { POST } from "../route";
import { ID_INCIDENTE_DEMO } from "@/core/demo/constantes";
import { MENSAJE_VISITANTE_SOLO_RESPUESTAS_FIJAS, RESPUESTAS_VISITANTE_FICTICIAS } from "@/core/demo/respuestas-ficticias";
import { generarToken, hashToken } from "@/lib/token";

/**
 * Extremo a extremo (ruta, servicio y base reales): el enlace de un visitante no guarda texto libre,
 * porque lo leería cualquiera en el panel de ejemplo (ADR-0010).
 */
const prisma = new PrismaClient();
const DEPTO = "96";
const MPIO = "96001";
const token = generarToken();
let creoIncidente = false;
let casoId = "";
let orgId = "";
let sesionId = "";
const modoPrevio = process.env.PUENTE_MODO;

beforeAll(async () => {
  process.env.PUENTE_MODO = "demo";
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ RUTA VISITANTE" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "TEST RUTA VISITANTE", tipo: "MUNICIPIO" },
    update: {},
  });
  creoIncidente = !(await prisma.incidente.findUnique({ where: { id: ID_INCIDENTE_DEMO } }));
  await prisma.incidente.upsert({
    where: { id: ID_INCIDENTE_DEMO },
    create: { id: ID_INCIDENTE_DEMO, nombre: "TEST simulacro", tipo: "SISMO", esSimulacro: true },
    update: {},
  });
  orgId = (await prisma.organizacion.create({ data: { nombre: "Org ruta visitante", nivelVerificacion: "BASICA" } })).id;
  const caso = await prisma.caso.create({
    data: {
      incidenteId: ID_INCIDENTE_DEMO,
      codMpio: MPIO,
      viaIntake: "AUTO_REPORTE",
      baseLicitud: "CONSENTIMIENTO",
      seguimientoTokenHash: hashToken(token),
      consentimiento: { create: { finalidad: "coordinar", politicaVersion: "v1", otorgadoEn: new Date() } },
      items: { create: [{ categoria: "AGUA_POTABLE", urgencia: "MODERADO", estado: "ASIGNADO" }] },
    },
    include: { items: true },
  });
  casoId = caso.id;
  const reclamo = await prisma.reclamo.create({
    data: { itemId: caso.items[0].id, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
  });
  sesionId = (
    await prisma.relaySession.create({
      data: { reclamoId: reclamo.id, casoId, organizacionId: orgId, canal: "WEB", estado: "ABIERTA", expiraEn: new Date(Date.now() + 86_400_000) },
    })
  ).id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { id: casoId } });
  if (creoIncidente) await prisma.incidente.delete({ where: { id: ID_INCIDENTE_DEMO } });
  await prisma.organizacion.delete({ where: { id: orgId } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
  if (modoPrevio === undefined) delete process.env.PUENTE_MODO;
  else process.env.PUENTE_MODO = modoPrevio;
});

const enviar = (cuerpo: string) =>
  POST(
    new Request("http://localhost/api/seguimiento/x", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "203.0.113.96" },
      body: JSON.stringify({ sesionId, cuerpo }),
    }),
    { params: Promise.resolve({ token }) },
  );

describe("POST /api/seguimiento/[token] en el caso de un visitante", () => {
  it("422 con texto libre y 0 mensajes guardados", async () => {
    const res = await enviar("Soy Fulano de Tal y tengo diabetes");
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ ok: false, motivo: "SOLO_RESPUESTAS_DE_PRUEBA", error: MENSAJE_VISITANTE_SOLO_RESPUESTAS_FIJAS });
    expect(await prisma.relayMessage.count({ where: { sessionId: sesionId } })).toBe(0);
  });

  it("200 con una respuesta fija", async () => {
    expect((await enviar(RESPUESTAS_VISITANTE_FICTICIAS[0].cuerpo)).status).toBe(200);
  });
});
