import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { registrarSolicitud } from "../../intake/servicio";
import { crearServicioRevelacion } from "../reveal";
import { crearServicioRelay } from "../../relay/servicio";
import { aadPii, configDesdeValores, crearCifrador, type Cifrador } from "../cifrado";

/**
 * PII en reposo contra Postgres real: lo que un doble no demuestra es que la FILA CRUDA (lo que
 * vería un volcado o un SELECT) no contiene el dato en claro, y que la lectura por los servicios
 * lo devuelve intacto.
 */
const prisma = new PrismaClient();
const DEPTO = "91";
const MPIO = "91001";
const TELEFONO = "3009998877";

const cifrador: Cifrador = crearCifrador(
  configDesdeValores(JSON.stringify({ k1: Buffer.alloc(32, 7).toString("base64") }), "k1"),
);

let incidenteId: string;
let orgId: string;
let userId: string;

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ-CIFRADO" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "CIFRADO TEST", tipo: "MUNICIPIO" },
    update: {},
  });
  incidenteId = (await prisma.incidente.create({ data: { nombre: "TEST cifrado", tipo: "OTRO", fase: "AGUDA" } })).id;
  orgId = (await prisma.organizacion.create({ data: { nombre: "Org Cifrado", nivelVerificacion: "VERIFICADA_ALTA" } })).id;
  userId = (await prisma.user.create({ data: { nombre: "VolCifrado", rol: "VOLUNTARIO", organizacionId: orgId } })).id;
});

afterAll(async () => {
  await prisma.revelacionContacto.deleteMany({ where: { organizacionId: orgId } });
  await prisma.caso.deleteMany({ where: { codMpio: MPIO } });
  await prisma.incidente.delete({ where: { id: incidenteId } }).catch(() => {});
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.organizacion.deleteMany({ where: { id: orgId } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

async function nuevoCasoReclamado() {
  const res = await registrarSolicitud(
    {
      texto: `Hay un niño atrapado, llamar a Juan Pérez al ${TELEFONO}`,
      codMpio: MPIO,
      viaIntake: "AUTO_REPORTE",
      canal: "WEB",
      consentimiento: true,
      contacto: { nombre: "Juan Pérez", telefono: TELEFONO, direccionExacta: "Calle 5 #4-3" },
      latExacta: 1.15,
      lngExacta: -76.65,
    },
    { prisma, modo: "piloto", cifrador },
  );
  const item = await prisma.itemDeAyuda.findFirstOrThrow({ where: { casoId: res.casoId } });
  const reclamo = await prisma.reclamo.create({
    data: { itemId: item.id, reclamantePor: "ORGANIZACION", organizacionId: orgId, estado: "ACTIVO" },
  });
  return { casoId: res.casoId, reclamoId: reclamo.id };
}

describe("PII cifrada en reposo (integración)", () => {
  it("la fila CRUDA de caso_contacto no contiene teléfono, nombre, dirección ni texto en claro", async () => {
    const { casoId } = await nuevoCasoReclamado();
    const filas = await prisma.$queryRaw<Array<Record<string, unknown>>>`
      SELECT "nombre","telefono","direccionExacta","textoOriginal","ubicacionCifrada"
      FROM caso_contacto WHERE "casoId" = ${casoId}::uuid`;
    expect(filas).toHaveLength(1);
    const volcado = JSON.stringify(filas[0]);
    for (const plano of [TELEFONO, "Juan", "Calle 5", "atrapado"]) expect(volcado).not.toContain(plano);
    for (const columna of ["nombre", "telefono", "direccionExacta", "textoOriginal", "ubicacionCifrada"]) {
      expect(String(filas[0][columna])).toMatch(/^v1\.k1\./);
    }
    // La ubicación cifrada contiene las coordenadas; los Float legados se conservan.
    expect(JSON.parse(cifrador.descifrar(String(filas[0].ubicacionCifrada), aadPii("caso_contacto", "ubicacionCifrada", casoId)))).toEqual({
      lat: 1.15,
      lng: -76.65,
    });
  });

  it("reveal DIRECTO devuelve teléfono y dirección en claro", async () => {
    const { casoId, reclamoId } = await nuevoCasoReclamado();
    await prisma.caso.update({ where: { id: casoId }, data: { estadoVerificacion: "VERIFICADO" } });
    const r = await crearServicioRevelacion({ prisma, cifrador }).revelarContacto({
      casoId,
      reclamoId,
      usuarioId: userId,
      organizacionId: orgId,
      ip: "10.0.0.9",
    });
    expect(r).toMatchObject({ ok: true, tipo: "DIRECTO", telefono: TELEFONO, direccionExacta: "Calle 5 #4-3" });
  });

  it("registro LEGADO en claro (sin sobre) sigue leyéndose: migración perezosa", async () => {
    const { casoId, reclamoId } = await nuevoCasoReclamado();
    await prisma.caso.update({ where: { id: casoId }, data: { estadoVerificacion: "VERIFICADO" } });
    await prisma.casoContacto.update({ where: { casoId }, data: { telefono: "3101112233", direccionExacta: "Vereda X" } });
    const r = await crearServicioRevelacion({ prisma, cifrador }).revelarContacto({
      casoId,
      reclamoId,
      usuarioId: userId,
      organizacionId: orgId,
      ip: "10.0.0.9",
    });
    expect(r).toMatchObject({ ok: true, telefono: "3101112233", direccionExacta: "Vereda X" });
  });

  it("un sobre copiado a OTRO caso no descifra (el AAD ata el dato a su fila)", async () => {
    const a = await nuevoCasoReclamado();
    const b = await nuevoCasoReclamado();
    await prisma.caso.update({ where: { id: b.casoId }, data: { estadoVerificacion: "VERIFICADO" } });
    const deA = await prisma.casoContacto.findUniqueOrThrow({ where: { casoId: a.casoId } });
    await prisma.casoContacto.update({ where: { casoId: b.casoId }, data: { telefono: deA.telefono } });
    await expect(
      crearServicioRevelacion({ prisma, cifrador }).revelarContacto({
        casoId: b.casoId,
        reclamoId: b.reclamoId,
        usuarioId: userId,
        organizacionId: orgId,
        ip: "10.0.0.9",
      }),
    ).rejects.toMatchObject({ codigo: "AUTENTICACION_FALLIDA" });
  });

  it("relay: el cuerpo se guarda cifrado y se lista en claro; un mensaje legado en claro sigue visible", async () => {
    const { casoId, reclamoId } = await nuevoCasoReclamado();
    // piloto: el teléfono del cuerpo es el punto del test (PII cifrada en reposo); en demo se rechazaría.
    const relay = crearServicioRelay({ prisma, cifrador, modo: "piloto" });
    const hilo = await relay.abrirHilo({ reclamoId });
    if (!hilo.ok) throw new Error(`no se abrió el hilo: ${hilo.motivo}`);

    const cuerpo = `Estamos en la casa azul, mi número es ${TELEFONO}`;
    const enviado = await relay.enviarMensajeVictima({ casoId, sesionId: hilo.sesionId, cuerpo });
    expect(enviado.ok).toBe(true);

    const crudo = await prisma.$queryRaw<Array<{ cuerpo: string }>>`
      SELECT "cuerpo" FROM relay_message WHERE "sessionId" = ${hilo.sesionId}::uuid`;
    expect(crudo).toHaveLength(1);
    expect(crudo[0].cuerpo).not.toContain(TELEFONO);
    expect(crudo[0].cuerpo).toMatch(/^v1\.k1\./);

    await prisma.relayMessage.create({ data: { sessionId: hilo.sesionId, emisor: "SISTEMA", cuerpo: "mensaje legado en claro" } });
    const hilos = await relay.listarHilosVictima({ casoId });
    expect(hilos[0].mensajes.map((m) => m.cuerpo)).toEqual([cuerpo, "mensaje legado en claro"]);
  });
});
