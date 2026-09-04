import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { registrarSolicitud } from "../servicio";
import { casoPorSeguimiento } from "../../relay/seguimiento";
import { purgarPiiVencida } from "../../privacy/purga";
import { hashToken } from "../../../lib/token";

/**
 * Test de INTEGRACIÓN del servicio de intake contra Postgres real.
 * Usa fixtures propios (depto/municipio/incidente "TEST") y limpia al final.
 * Requiere DATABASE_URL apuntando a una DB migrada (local:5436 o el servicio de CI).
 */
const prisma = new PrismaClient();

const DEPTO = "99";
const MPIO = "99001";
let incidenteId: string;

beforeAll(async () => {
  await prisma.departamento.upsert({
    where: { codDane: DEPTO },
    create: { codDane: DEPTO, nombre: "ZZ TEST" },
    update: {},
  });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "TEST MPIO", tipo: "MUNICIPIO" },
    update: {},
  });
  const inc = await prisma.incidente.create({
    data: { nombre: "TEST incidente", tipo: "OTRO", fase: "AGUDA" },
  });
  incidenteId = inc.id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { codMpio: MPIO } });
  await prisma.incidente.delete({ where: { id: incidenteId } }).catch(() => {});
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("registrarSolicitud (integración)", () => {
  it("AUTO_REPORTE persiste caso + PII segregada + consentimiento, sin filtrar PII al público", async () => {
    const res = await registrarSolicitud(
      {
        texto: "Somos 3 y hay un niño atrapado. Llamar a Juan Pérez al 3009998877.",
        codMpio: MPIO,
        viaIntake: "AUTO_REPORTE",
        canal: "WEB",
        consentimiento: true,
        contacto: { nombre: "Juan Pérez", telefono: "3009998877" },
      },
      { prisma },
    );

    expect(res.casoId).toBeTruthy();
    expect(res.categorias).toContain("RESCATE_BUSQUEDA");

    const caso = await prisma.caso.findUniqueOrThrow({
      where: { id: res.casoId },
      include: { contacto: true, consentimiento: true, items: true },
    });

    // Base de licitud correcta + consentimiento registrado.
    expect(caso.baseLicitud).toBe("CONSENTIMIENTO");
    expect(caso.consentimiento?.otorgadoEn).toBeTruthy();

    // PII segregada en su tabla, con el texto original crudo.
    expect(caso.contacto?.telefono).toBe("3009998877");
    expect(caso.contacto?.textoOriginal).toContain("Juan Pérez");

    // INVARIANTE DURO: el resumen público NO contiene el teléfono ni el nombre.
    expect(caso.resumenPublico ?? "").not.toContain("3009998877");
    expect(caso.resumenPublico ?? "").not.toContain("Juan");

    // Prioridad crítica por atrapados.
    expect(caso.prioridadNivel).toBe("CRITICO");
    expect(caso.items.length).toBeGreaterThan(0);
  });

  it("AUTO_REPORTE emite un token de seguimiento; solo el HASH se guarda y resuelve el caso", async () => {
    const res = await registrarSolicitud(
      { texto: "sin agua en el barrio", codMpio: MPIO, viaIntake: "AUTO_REPORTE", canal: "WEB", consentimiento: true },
      { prisma },
    );
    expect(res.seguimientoToken).toBeTruthy();
    const token = res.seguimientoToken!;

    // En la DB vive el HASH, no el crudo.
    const caso = await prisma.caso.findUniqueOrThrow({ where: { id: res.casoId }, select: { seguimientoTokenHash: true } });
    expect(caso.seguimientoTokenHash).toBe(hashToken(token));
    expect(caso.seguimientoTokenHash).not.toBe(token);

    // El resolver autentica a la víctima por su token.
    const resuelto = await casoPorSeguimiento(token, prisma);
    expect(resuelto?.id).toBe(res.casoId);
    expect(await casoPorSeguimiento("token-falso", prisma)).toBeNull();
  });

  it("el token de seguimiento EXPIRA con caducaPiiAt (no resuelve pasado el TTL)", async () => {
    const res = await registrarSolicitud(
      { texto: "auto reporte ttl", codMpio: MPIO, viaIntake: "AUTO_REPORTE", canal: "WEB", consentimiento: true },
      { prisma },
    );
    const token = res.seguimientoToken!;
    expect(await casoPorSeguimiento(token, prisma)).not.toBeNull();
    // Un "ahora" muy futuro (pasado caducaPiiAt) → el enlace ya no resuelve, aunque el cron no haya corrido.
    expect(await casoPorSeguimiento(token, prisma, new Date(Date.now() + 400 * 86_400_000))).toBeNull();
  });

  it("la purga INVALIDA el token de seguimiento (hash nulificado, deja de resolver)", async () => {
    const res = await registrarSolicitud(
      { texto: "auto reporte purga", codMpio: MPIO, viaIntake: "AUTO_REPORTE", canal: "WEB", consentimiento: true },
      { prisma },
    );
    const token = res.seguimientoToken!;
    await prisma.caso.update({ where: { id: res.casoId }, data: { caducaPiiAt: new Date(Date.now() - 1000) } });
    await purgarPiiVencida(prisma);
    expect(await casoPorSeguimiento(token, prisma)).toBeNull();
    const caso = await prisma.caso.findUniqueOrThrow({ where: { id: res.casoId }, select: { seguimientoTokenHash: true } });
    expect(caso.seguimientoTokenHash).toBeNull();
  });

  it("el token de seguimiento deja de resolver si se REVOCA el consentimiento (aunque no se purgue)", async () => {
    const res = await registrarSolicitud(
      { texto: "auto reporte consent", codMpio: MPIO, viaIntake: "AUTO_REPORTE", canal: "WEB", consentimiento: true },
      { prisma },
    );
    const token = res.seguimientoToken!;
    expect(await casoPorSeguimiento(token, prisma)).not.toBeNull();
    await prisma.consentimiento.update({ where: { casoId: res.casoId }, data: { revocadoEn: new Date() } });
    expect(await casoPorSeguimiento(token, prisma)).toBeNull();
  });

  it("TERCERO NO emite token de seguimiento (no hubo auto-reporte)", async () => {
    const res = await registrarSolicitud(
      { texto: "reporte de un tercero", codMpio: MPIO, viaIntake: "TERCERO", canal: "WEB", consentimiento: false },
      { prisma },
    );
    expect(res.seguimientoToken).toBeUndefined();
  });

  it("la respuesta idempotente NO devuelve el token (el plano nunca se persiste)", async () => {
    const key = `seg-${Date.now()}`;
    const input = { texto: "auto reporte idem", codMpio: MPIO, viaIntake: "AUTO_REPORTE" as const, canal: "WEB" as const, consentimiento: true };
    const a = await registrarSolicitud(input, { prisma, idempotencyKey: key });
    const b = await registrarSolicitud(input, { prisma, idempotencyKey: key });
    expect(a.seguimientoToken).toBeTruthy();
    expect(b.idempotente).toBe(true);
    expect(b.seguimientoToken).toBeUndefined(); // no vino de la respuesta guardada
    await prisma.idempotencyKey.delete({ where: { key } }).catch(() => {});
  });

  it("TERCERO usa base INTERES_VITAL y NO crea consentimiento", async () => {
    const res = await registrarSolicitud(
      {
        texto: "Mi vecino quedó bajo escombros, no responde",
        codMpio: MPIO,
        viaIntake: "TERCERO",
        canal: "WEB",
        consentimiento: false,
      },
      { prisma },
    );
    const caso = await prisma.caso.findUniqueOrThrow({
      where: { id: res.casoId },
      include: { consentimiento: true },
    });
    expect(caso.baseLicitud).toBe("INTERES_VITAL");
    expect(caso.consentimiento).toBeNull();
  });

  it("es idempotente: la misma clave no crea un segundo caso", async () => {
    const key = `test-${Date.now()}`;
    const a = await registrarSolicitud(
      { texto: "No tenemos agua", codMpio: MPIO, viaIntake: "TERCERO", canal: "WEB", consentimiento: false },
      { prisma, idempotencyKey: key },
    );
    const b = await registrarSolicitud(
      { texto: "No tenemos agua", codMpio: MPIO, viaIntake: "TERCERO", canal: "WEB", consentimiento: false },
      { prisma, idempotencyKey: key },
    );
    expect(a.casoId).toBe(b.casoId);
    expect(b.idempotente).toBe(true);
    await prisma.idempotencyKey.delete({ where: { key } }).catch(() => {});
  });

  it("idempotencia CONCURRENTE: dos peticiones simultáneas con la misma clave → un solo caso", async () => {
    const key = `conc-${Date.now()}`;
    const texto = `marcador-${Date.now()} sin agua`;
    const input = {
      texto,
      codMpio: MPIO,
      viaIntake: "TERCERO" as const,
      canal: "WEB" as const,
      consentimiento: false,
    };
    const [a, b] = await Promise.all([
      registrarSolicitud(input, { prisma, idempotencyKey: key }),
      registrarSolicitud(input, { prisma, idempotencyKey: key }),
    ]);
    expect(a.casoId).toBe(b.casoId);
    const casos = await prisma.caso.findMany({
      where: { codMpio: MPIO, contacto: { is: { textoOriginal: texto } } },
    });
    expect(casos.length).toBe(1); // ← fallaría sin la reserva de clave DENTRO de la tx
    await prisma.idempotencyKey.delete({ where: { key } }).catch(() => {});
  });

  it("reusar la clave con un cuerpo DISTINTO es rechazado (CLAVE_REUSADA)", async () => {
    const key = `reuse-${Date.now()}`;
    await registrarSolicitud(
      { texto: "sin agua", codMpio: MPIO, viaIntake: "TERCERO", canal: "WEB", consentimiento: false },
      { prisma, idempotencyKey: key },
    );
    await expect(
      registrarSolicitud(
        { texto: "OTRA emergencia distinta", codMpio: MPIO, viaIntake: "TERCERO", canal: "WEB", consentimiento: false },
        { prisma, idempotencyKey: key },
      ),
    ).rejects.toThrow(/idempotencia/i);
    await prisma.idempotencyKey.delete({ where: { key } }).catch(() => {});
  });
});
