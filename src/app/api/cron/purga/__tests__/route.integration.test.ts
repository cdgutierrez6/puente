import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { PrismaClient } from "@prisma/client";

// Debe fijarse ANTES de que `lib/env` se cachee (lo primero que importa la ruta).
const SECRETO = vi.hoisted(() => {
  const s = "c".repeat(40);
  process.env.CRON_SECRET = s;
  return s;
});

import { GET } from "../route";
import { casoPorSeguimiento } from "@/core/relay/seguimiento";
import { generarToken, hashToken } from "@/lib/token";

/** Integración del cron: auth fail-closed con 0 borrados verificados, y efecto real de la purga. */
const prisma = new PrismaClient();
const DEPTO = "92";
const MPIO = "92003";
let incidenteId: string;
let orgId: string;

const llamar = (authorization?: string) =>
  new Request("http://localhost/api/cron/purga", { headers: authorization ? { authorization } : {} });

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ-CRON" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "CRON", tipo: "MUNICIPIO" },
    update: {},
  });
  incidenteId = (await prisma.incidente.create({ data: { nombre: "cron test", tipo: "OTRO", fase: "AGUDA" } })).id;
  orgId = (await prisma.organizacion.create({ data: { nombre: "Org Cron", nivelVerificacion: "BASICA" } })).id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { incidenteId } });
  await prisma.incidente.delete({ where: { id: incidenteId } }).catch(() => {});
  await prisma.organizacion.delete({ where: { id: orgId } }).catch(() => {});
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

async function casoVencidoConHilo() {
  const token = generarToken();
  const caso = await prisma.caso.create({
    data: {
      incidenteId,
      codMpio: MPIO,
      viaIntake: "AUTO_REPORTE",
      baseLicitud: "CONSENTIMIENTO",
      caducaPiiAt: new Date(Date.now() - 1000),
      seguimientoTokenHash: hashToken(token),
      contacto: { create: { telefono: "3000000003", textoOriginal: "dato" } },
      consentimiento: { create: { finalidad: "x", politicaVersion: "v1", otorgadoEn: new Date() } },
      items: { create: [{ categoria: "RESCATE_BUSQUEDA", urgencia: "CRITICO_VIDA", estado: "ASIGNADO" }] },
    },
    include: { items: true },
  });
  const reclamo = await prisma.reclamo.create({
    data: { itemId: caso.items[0].id, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
  });
  const sesion = await prisma.relaySession.create({
    data: {
      reclamoId: reclamo.id,
      casoId: caso.id,
      organizacionId: orgId,
      expiraEn: new Date(Date.now() + 86_400_000),
      mensajes: { create: [{ emisor: "VICTIMA", cuerpo: "mensaje" }] },
    },
  });
  return { casoId: caso.id, token, sesionId: sesion.id };
}

describe("GET /api/cron/purga (integración)", () => {
  it("sin header o con secreto erróneo: 401 y 0 borrados", async () => {
    const f = await casoVencidoConHilo();
    for (const h of [undefined, `Bearer ${"z".repeat(40)}`]) {
      expect((await GET(llamar(h))).status).toBe(401);
    }
    const caso = await prisma.caso.findUniqueOrThrow({ where: { id: f.casoId }, include: { contacto: true } });
    expect(caso.contacto).not.toBeNull();
    expect(caso.piiPurgadoEn).toBeNull();
  });

  it("con el secreto correcto: purga, invalida el token y cierra las sesiones del caso; segunda corrida OK", async () => {
    const f = await casoVencidoConHilo();
    const antes = await prisma.caso.findUniqueOrThrow({ where: { id: f.casoId }, select: { seguimientoTokenHash: true } });
    expect(antes.seguimientoTokenHash).toBe(hashToken(f.token));

    const res = await GET(llamar(`Bearer ${SECRETO}`));
    expect(res.status).toBe(200);

    expect(await casoPorSeguimiento(f.token, prisma)).toBeNull();
    const caso = await prisma.caso.findUniqueOrThrow({ where: { id: f.casoId }, include: { contacto: true } });
    expect(caso.contacto).toBeNull();
    expect(caso.seguimientoTokenHash).toBeNull();
    const sesion = await prisma.relaySession.findUniqueOrThrow({ where: { id: f.sesionId } });
    expect(sesion.estado).toBe("EXPIRADA");
    expect(await prisma.relayMessage.count({ where: { sessionId: f.sesionId } })).toBe(0);

    expect((await GET(llamar(`Bearer ${SECRETO}`))).status).toBe(200);
  });

  it("sin CRON_SECRET configurado: 500 y NO ejecuta (0 borrados)", async () => {
    const f = await casoVencidoConHilo();
    vi.resetModules();
    const previo = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    try {
      const { GET: GETSinSecreto } = await import("../route");
      expect((await GETSinSecreto(llamar(`Bearer ${SECRETO}`))).status).toBe(500);
    } finally {
      process.env.CRON_SECRET = previo;
    }
    const caso = await prisma.caso.findUniqueOrThrow({ where: { id: f.casoId }, include: { contacto: true } });
    expect(caso.contacto).not.toBeNull();
    expect(caso.piiPurgadoEn).toBeNull();
  });
});
