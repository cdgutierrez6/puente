import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { ejecutarMantenimiento } from "../mantenimiento";

/** Integración: el barrido contra Postgres real. Cada fila se verifica por su id (la BD se comparte). */
const prisma = new PrismaClient();
const DEPTO = "92";
const MPIO = "92001";
const HORA = 3_600_000;
const DIA = 24 * HORA;
const prefijo = `mant-${Date.now()}`;

let incidenteId: string;
let orgId: string;
let userId: string;

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ-MANT" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "MANT TEST", tipo: "MUNICIPIO" },
    update: {},
  });
  incidenteId = (await prisma.incidente.create({ data: { nombre: "mantenimiento test", tipo: "OTRO", fase: "AGUDA" } })).id;
  orgId = (await prisma.organizacion.create({ data: { nombre: "Org Mant", nivelVerificacion: "BASICA" } })).id;
  userId = (await prisma.user.create({ data: { nombre: "VolMant", rol: "VOLUNTARIO", organizacionId: orgId } })).id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { incidenteId } });
  await prisma.incidente.delete({ where: { id: incidenteId } }).catch(() => {});
  await prisma.user.delete({ where: { id: userId } }).catch(() => {});
  await prisma.organizacion.delete({ where: { id: orgId } }).catch(() => {});
  await prisma.idempotencyKey.deleteMany({ where: { key: { startsWith: prefijo } } });
  await prisma.rateLimit.deleteMany({ where: { clave: { startsWith: prefijo } } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

async function casoConReclamo(caducaPiiAt: Date | null) {
  const caso = await prisma.caso.create({
    data: {
      incidenteId,
      codMpio: MPIO,
      viaIntake: "AUTO_REPORTE",
      baseLicitud: "CONSENTIMIENTO",
      caducaPiiAt,
      seguimientoTokenHash: `hash-${Math.random()}`,
      contacto: { create: { telefono: "3000000001", textoOriginal: "texto" } },
      consentimiento: { create: { finalidad: "x", politicaVersion: "v1", otorgadoEn: new Date() } },
      items: { create: [{ categoria: "RESCATE_BUSQUEDA", urgencia: "CRITICO_VIDA", estado: "ASIGNADO" }] },
    },
    include: { items: true },
  });
  const reclamo = await prisma.reclamo.create({
    data: { itemId: caso.items[0].id, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
  });
  return { casoId: caso.id, reclamoId: reclamo.id };
}

describe("ejecutarMantenimiento (integración)", () => {
  it("barre cada categoría vencida, conserva lo vigente y es idempotente", async () => {
    const ahora = new Date();

    // PII vencida (con sesión de relay y mensaje) vs vigente
    const vencido = await casoConReclamo(new Date(ahora.getTime() - 1000));
    const vigente = await casoConReclamo(new Date(ahora.getTime() + DIA));
    const sesionVencidoCaso = await prisma.relaySession.create({
      data: {
        reclamoId: vencido.reclamoId,
        casoId: vencido.casoId,
        organizacionId: orgId,
        expiraEn: new Date(ahora.getTime() + DIA),
        mensajes: { create: [{ emisor: "VICTIMA", cuerpo: "dato personal" }] },
      },
    });

    // Sesión ABIERTA ya vencida (caso vigente) y otra ABIERTA vigente
    const sesionVencida = await prisma.relaySession.create({
      data: { reclamoId: vigente.reclamoId, casoId: vigente.casoId, organizacionId: orgId, expiraEn: new Date(ahora.getTime() - HORA) },
    });

    // Idempotencia: 49 h (se va) vs 47 h (se queda)
    await prisma.idempotencyKey.createMany({
      data: [
        { key: `${prefijo}-vieja`, creadoEn: new Date(ahora.getTime() - 49 * HORA) },
        { key: `${prefijo}-reciente`, creadoEn: new Date(ahora.getTime() - 47 * HORA) },
      ],
    });

    // Rate limit vencido vs vigente
    await prisma.rateLimit.createMany({
      data: [
        { clave: `${prefijo}-vencida`, conteo: 3, reinicioEn: new Date(ahora.getTime() - 1000) },
        { clave: `${prefijo}-viva`, conteo: 3, reinicioEn: new Date(ahora.getTime() + HORA) },
      ],
    });

    // IP de revelaciones: 91 días (se anonimiza) vs 89 días (se conserva)
    const base = { casoId: vigente.casoId, usuarioId: userId, tipoRevelacion: "MEDIADO" as const };
    const ipVieja = await prisma.revelacionContacto.create({ data: { ...base, ip: "10.0.0.1", reveladoEn: new Date(ahora.getTime() - 91 * DIA) } });
    const ipReciente = await prisma.revelacionContacto.create({ data: { ...base, ip: "10.0.0.2", reveladoEn: new Date(ahora.getTime() - 89 * DIA) } });

    const r1 = await ejecutarMantenimiento(prisma, { ahora });
    expect(r1.fallos).toEqual([]);
    expect(r1.purgados).toBeGreaterThanOrEqual(5);

    // PII: contacto borrado, token invalidado, mensajes borrados, sesión expirada
    const cV = await prisma.caso.findUniqueOrThrow({ where: { id: vencido.casoId }, include: { contacto: true } });
    expect(cV.contacto).toBeNull();
    expect(cV.piiPurgadoEn).not.toBeNull();
    expect(cV.seguimientoTokenHash).toBeNull();
    expect(await prisma.relayMessage.count({ where: { sessionId: sesionVencidoCaso.id } })).toBe(0);
    expect((await prisma.relaySession.findUniqueOrThrow({ where: { id: sesionVencidoCaso.id } })).estado).toBe("EXPIRADA");
    const cVig = await prisma.caso.findUniqueOrThrow({ where: { id: vigente.casoId }, include: { contacto: true } });
    expect(cVig.contacto).not.toBeNull();
    expect(cVig.seguimientoTokenHash).not.toBeNull();

    // Relay vencido
    expect((await prisma.relaySession.findUniqueOrThrow({ where: { id: sesionVencida.id } })).estado).toBe("EXPIRADA");

    // Idempotencia
    expect(await prisma.idempotencyKey.findUnique({ where: { key: `${prefijo}-vieja` } })).toBeNull();
    expect(await prisma.idempotencyKey.findUnique({ where: { key: `${prefijo}-reciente` } })).not.toBeNull();

    // Rate limit
    expect(await prisma.rateLimit.findUnique({ where: { clave: `${prefijo}-vencida` } })).toBeNull();
    expect(await prisma.rateLimit.findUnique({ where: { clave: `${prefijo}-viva` } })).not.toBeNull();

    // IP: anonimizada pero la fila de auditoría sigue
    expect((await prisma.revelacionContacto.findUniqueOrThrow({ where: { id: ipVieja.id } })).ip).toBeNull();
    expect((await prisma.revelacionContacto.findUniqueOrThrow({ where: { id: ipReciente.id } })).ip).toBe("10.0.0.2");

    // Segunda corrida: no falla y nada de lo nuestro queda pendiente
    const r2 = await ejecutarMantenimiento(prisma, { ahora });
    expect(r2.fallos).toEqual([]);
    expect(r2.restantes).toBe(0);
  });

  it("procesa por lotes: con lote 2 y 5 filas vencidas termina en varias rondas", async () => {
    const ahora = new Date();
    await prisma.rateLimit.createMany({
      data: Array.from({ length: 5 }, (_, i) => ({ clave: `${prefijo}-lote-${i}`, conteo: 1, reinicioEn: new Date(ahora.getTime() - 1000) })),
    });
    const r = await ejecutarMantenimiento(prisma, { ahora, tamanoLote: 2 });
    expect(r.porTarea.rateLimit.procesados).toBeGreaterThanOrEqual(5);
    expect(await prisma.rateLimit.count({ where: { clave: { startsWith: `${prefijo}-lote-` } } })).toBe(0);
  });

  it("barre decenas de miles de rate_limit vencidos por rango, en lotes grandes, sin tocar las vivas", async () => {
    const ahora = new Date();
    const TOTAL = 12_000; // > 2 lotes masivos (5 000): obliga a varias rondas de DELETE por rango
    await prisma.rateLimit.createMany({
      data: Array.from({ length: TOTAL }, (_, i) => ({
        clave: `${prefijo}-masa-${i}`,
        conteo: 1,
        reinicioEn: new Date(ahora.getTime() - 1000 - i * 10), // fechas distintas: la frontera parte el lote
      })),
    });
    await prisma.rateLimit.create({ data: { clave: `${prefijo}-masa-viva`, conteo: 1, reinicioEn: new Date(ahora.getTime() + 60_000) } });

    const r = await ejecutarMantenimiento(prisma, { ahora });

    expect(r.fallos).toEqual([]);
    expect(r.porTarea.rateLimit.procesados).toBeGreaterThanOrEqual(TOTAL);
    expect(await prisma.rateLimit.count({ where: { clave: { startsWith: `${prefijo}-masa-`, not: `${prefijo}-masa-viva` } } })).toBe(0);
    expect(await prisma.rateLimit.findUnique({ where: { clave: `${prefijo}-masa-viva` } })).not.toBeNull();
  });

  it("es reanudable: sin presupuesto no borra nada y lo deja reportado; la siguiente corrida termina", async () => {
    const ahora = new Date();
    await prisma.rateLimit.createMany({
      data: Array.from({ length: 30 }, (_, i) => ({ clave: `${prefijo}-reanuda-${i}`, conteo: 1, reinicioEn: new Date(ahora.getTime() - 1000 - i) })),
    });

    const sinTiempo = await ejecutarMantenimiento(prisma, { ahora, presupuestoMs: 0 });
    expect(sinTiempo.presupuestoAgotado).toBe(true);
    expect(sinTiempo.restantes).toBeGreaterThanOrEqual(30);
    expect(await prisma.rateLimit.count({ where: { clave: { startsWith: `${prefijo}-reanuda-` } } })).toBe(30);

    const conTiempo = await ejecutarMantenimiento(prisma, { ahora });
    expect(conTiempo.fallos).toEqual([]);
    expect(await prisma.rateLimit.count({ where: { clave: { startsWith: `${prefijo}-reanuda-` } } })).toBe(0);
  });

  it("idempotency_key: el barrido por rango borra las viejas (>48 h) en un lote y conserva las recientes", async () => {
    const ahora = new Date();
    await prisma.idempotencyKey.createMany({
      data: [
        ...Array.from({ length: 200 }, (_, i) => ({ key: `${prefijo}-idem-vieja-${i}`, creadoEn: new Date(ahora.getTime() - 49 * HORA - i * 1000) })),
        { key: `${prefijo}-idem-nueva`, creadoEn: new Date(ahora.getTime() - HORA) },
      ],
    });
    const r = await ejecutarMantenimiento(prisma, { ahora });
    expect(r.fallos).toEqual([]);
    expect(await prisma.idempotencyKey.count({ where: { key: { startsWith: `${prefijo}-idem-vieja-` } } })).toBe(0);
    expect(await prisma.idempotencyKey.findUnique({ where: { key: `${prefijo}-idem-nueva` } })).not.toBeNull();
  });
});
