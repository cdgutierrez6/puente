import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { hashearPassword, verificarPassword } from "../../../lib/password";
import { hashToken } from "../../../lib/token";
import { agregadoMapa } from "../../zones/mapa";
import { computarIndicesZona } from "../../zones/computo";
import { getIncidenteActivo } from "../../incidentes/activo";
import { evaluarVigencia } from "../../relay/vigencia";
import { UMBRAL_K_ANONIMATO } from "../../zones/contract";
import {
  EMAIL_COORDINADOR_DEMO,
  EMAIL_VOLUNTARIO_DEMO,
  ID_INCIDENTE_DEMO,
  ID_ORG_DEMO,
  PREFIJO_EJEMPLO,
  TOKEN_SEGUIMIENTO_DEMO,
  esTelefonoFicticio,
} from "../constantes";
import { MUNICIPIOS_DEMO } from "../datos";
import { IncidenteRealActivoError, resetearDemo, restablecerDemo, sembrarDemo, type OpcionesSembrado } from "../sembrar";

/**
 * Integración del seed demo contra Postgres real. Comparte BD con otros archivos, por eso solo
 * toca filas del demo (ids deterministas) y las limpia al terminar; la geografía (departamento/
 * municipio) es dato de referencia compartido y se deja.
 */
const prisma = new PrismaClient();
const PASSWORD_DE_PRUEBA = "clave-solo-para-esta-prueba-1";
let opciones: OpcionesSembrado;

const contarDelDemo = async () => ({
  casos: await prisma.caso.count({ where: { incidenteId: ID_INCIDENTE_DEMO } }),
  contactos: await prisma.casoContacto.count({ where: { caso: { incidenteId: ID_INCIDENTE_DEMO } } }),
  consentimientos: await prisma.consentimiento.count({ where: { caso: { incidenteId: ID_INCIDENTE_DEMO } } }),
  items: await prisma.itemDeAyuda.count({ where: { caso: { incidenteId: ID_INCIDENTE_DEMO } } }),
  reclamos: await prisma.reclamo.count({ where: { item: { caso: { incidenteId: ID_INCIDENTE_DEMO } } } }),
  hilos: await prisma.relaySession.count({ where: { caso: { incidenteId: ID_INCIDENTE_DEMO } } }),
  mensajes: await prisma.relayMessage.count({ where: { session: { caso: { incidenteId: ID_INCIDENTE_DEMO } } } }),
  revelaciones: await prisma.revelacionContacto.count({ where: { caso: { incidenteId: ID_INCIDENTE_DEMO } } }),
  zonas: await prisma.zonaVulnerabilidad.count({ where: { incidenteId: ID_INCIDENTE_DEMO } }),
  usuarios: await prisma.user.count({ where: { email: { in: [EMAIL_COORDINADOR_DEMO, EMAIL_VOLUNTARIO_DEMO] } } }),
  ofertas: await prisma.ofertaAyuda.count({ where: { organizacionId: ID_ORG_DEMO } }),
});

async function limpiar() {
  await resetearDemo(prisma);
  await prisma.ofertaAyuda.deleteMany({ where: { organizacionId: ID_ORG_DEMO } });
  await prisma.user.deleteMany({ where: { email: { in: [EMAIL_COORDINADOR_DEMO, EMAIL_VOLUNTARIO_DEMO] } } });
  await prisma.organizacion.deleteMany({ where: { id: ID_ORG_DEMO } });
  await prisma.incidente.deleteMany({ where: { id: ID_INCIDENTE_DEMO } });
}

/**
 * Otros archivos de integración dejan incidentes REALES activos huérfanos en la BD de pruebas
 * compartida, y el seed (con razón) se niega a sembrar junto a uno real. Se cierran solo los que
 * llevan más de 10 minutos: son basura de corridas anteriores; uno más joven puede ser de una
 * corrida en vuelo y no se toca (si estorba, el test falla y se reintenta).
 */
const EDAD_MINIMA_HUERFANO_MS = 10 * 60_000;
async function cerrarIncidentesRealesHuerfanos() {
  await prisma.incidente.updateMany({
    where: { esSimulacro: false, fase: { not: "CERRADO" }, iniciadoEn: { lt: new Date(Date.now() - EDAD_MINIMA_HUERFANO_MS) } },
    data: { fase: "CERRADO", cerradoEn: new Date() },
  });
}

beforeAll(async () => {
  await cerrarIncidentesRealesHuerfanos();
  opciones = {
    passwordHash: await hashearPassword(PASSWORD_DE_PRUEBA),
    calcularZonas: (db, ahora, incidenteId) => computarIndicesZona(db, ahora, incidenteId),
  };
  await limpiar();
});

afterAll(async () => {
  await limpiar();
  await prisma.$disconnect();
});

describe("sembrarDemo", () => {
  it("es idempotente: dos corridas dejan exactamente los mismos conteos en todas las tablas", async () => {
    const primero = await sembrarDemo(prisma, opciones);
    const conteoPrimero = await contarDelDemo();
    const segundo = await sembrarDemo(prisma, opciones);
    const conteoSegundo = await contarDelDemo();

    expect(segundo).toEqual(primero);
    expect(conteoSegundo).toEqual(conteoPrimero);
    expect(conteoPrimero.usuarios).toBe(2);
  });

  it("deja el contenido pedido: ~40 casos, 1 reclamo activo, 2 hilos, zonas calculadas", async () => {
    const r = await sembrarDemo(prisma, opciones);
    expect(r.casos).toBeGreaterThanOrEqual(40);
    expect(r.items).toBeGreaterThanOrEqual(r.casos);
    expect(r.reclamosActivos).toBe(1);
    expect(r.hilos).toBe(2);
    expect(r.zonas).toBe(MUNICIPIOS_DEMO.length);
  });

  it("todo caso sembrado está etiquetado [Ejemplo] y pertenece a un simulacro", async () => {
    const incidente = await prisma.incidente.findUniqueOrThrow({ where: { id: ID_INCIDENTE_DEMO } });
    expect(incidente.esSimulacro).toBe(true);
    const casos = await prisma.caso.findMany({ where: { incidenteId: ID_INCIDENTE_DEMO }, select: { resumenPublico: true } });
    expect(casos.every((c) => c.resumenPublico?.startsWith(PREFIJO_EJEMPLO))).toBe(true);
  });

  it("todos los teléfonos persistidos pertenecen al rango ficticio", async () => {
    const contactos = await prisma.casoContacto.findMany({ where: { caso: { incidenteId: ID_INCIDENTE_DEMO } }, select: { telefono: true } });
    expect(contactos.length).toBeGreaterThanOrEqual(40);
    expect(contactos.every((c) => c.telefono !== null && esTelefonoFicticio(c.telefono))).toBe(true);
  });

  it("/api/mapa (agregadoMapa) publica al menos 5 zonas del demo, con k-anonimato respetado", async () => {
    const zonas = await agregadoMapa(prisma);
    const delDemo = zonas.filter((z) => MUNICIPIOS_DEMO.some((m) => m.codDane === z.codMpio));
    expect(delDemo.length).toBeGreaterThanOrEqual(5);
    for (const z of delDemo) {
      const esperado = MUNICIPIOS_DEMO.find((m) => m.codDane === z.codMpio)!.casos;
      expect(z.total).toBe(esperado);
      expect(z.total).toBeGreaterThanOrEqual(UMBRAL_K_ANONIMATO);
    }
  });

  it("la org demo es BASICA y los usuarios no tienen contraseña en claro (hash verificable con la de env)", async () => {
    const org = await prisma.organizacion.findUniqueOrThrow({ where: { id: ID_ORG_DEMO } });
    expect(org.nivelVerificacion).toBe("BASICA");
    const coord = await prisma.user.findUniqueOrThrow({ where: { email: EMAIL_COORDINADOR_DEMO } });
    expect(coord.rol).toBe("COORDINADOR");
    expect(coord.organizacionId).toBe(ID_ORG_DEMO);
    expect(coord.passwordHash).not.toContain(PASSWORD_DE_PRUEBA);
    expect(await verificarPassword(coord.passwordHash!, PASSWORD_DE_PRUEBA)).toBe(true);
  });

  it("re-sembrar devuelve la org a BASICA aunque alguien la haya promovido (nunca contacto directo en demo)", async () => {
    await prisma.organizacion.update({ where: { id: ID_ORG_DEMO }, data: { nivelVerificacion: "VERIFICADA_ALTA" } });
    await sembrarDemo(prisma, opciones);
    const org = await prisma.organizacion.findUniqueOrThrow({ where: { id: ID_ORG_DEMO } });
    expect(org.nivelVerificacion).toBe("BASICA");
  });

  it("rotar la contraseña y re-sembrar actualiza el hash", async () => {
    const nueva = "otra-clave-solo-de-prueba-2";
    await sembrarDemo(prisma, { ...opciones, passwordHash: await hashearPassword(nueva) });
    const coord = await prisma.user.findUniqueOrThrow({ where: { email: EMAIL_COORDINADOR_DEMO } });
    expect(await verificarPassword(coord.passwordHash!, nueva)).toBe(true);
    await sembrarDemo(prisma, opciones);
  });

  it("es el incidente activo y su hilo abierto es operable según la vigencia real del relay", async () => {
    const activo = await getIncidenteActivo(prisma);
    expect(activo?.id).toBe(ID_INCIDENTE_DEMO);

    const hilo = await prisma.relaySession.findFirstOrThrow({
      where: { estado: "ABIERTA", caso: { incidenteId: ID_INCIDENTE_DEMO } },
      include: { reclamo: true, caso: { include: { consentimiento: true } }, organizacion: true },
    });
    const vigencia = evaluarVigencia(
      {
        reclamoEstado: hilo.reclamo.estado,
        orgNivel: hilo.organizacion!.nivelVerificacion,
        esPrivilegiado: false, // sin atajo: la org BASICA debe bastar por sí sola
        piiPurgadoEn: hilo.caso.piiPurgadoEn,
        base: hilo.caso.baseLicitud,
        consent: hilo.caso.consentimiento,
        sessionExpiraEn: hilo.expiraEn,
      },
      new Date(),
    );
    expect(vigencia).toEqual({ vigente: true });
    expect(hilo.esSimulacro).toBe(true);
  });

  it("el token público de seguimiento resuelve al caso del recorrido y nada más", async () => {
    const casos = await prisma.caso.findMany({ where: { seguimientoTokenHash: hashToken(TOKEN_SEGUIMIENTO_DEMO) } });
    expect(casos).toHaveLength(1);
    expect(casos[0].incidenteId).toBe(ID_INCIDENTE_DEMO);
  });

  it("se niega a sembrar si hay un incidente REAL activo y no escribe nada", async () => {
    await resetearDemo(prisma);
    const antes = await contarDelDemo();
    const real = await prisma.incidente.create({ data: { nombre: "real activo (test demo)", tipo: "OTRO", fase: "AGUDA", esSimulacro: false } });
    try {
      await expect(sembrarDemo(prisma, opciones)).rejects.toBeInstanceOf(IncidenteRealActivoError);
      expect(await contarDelDemo()).toEqual(antes);
    } finally {
      await prisma.incidente.delete({ where: { id: real.id } });
    }
    await sembrarDemo(prisma, opciones);
  });
});

describe("resetearDemo / restablecerDemo", () => {
  it("borra los casos del demo (sembrados y de visitantes) y conserva usuarios, org y geografía", async () => {
    await sembrarDemo(prisma, opciones);
    await prisma.caso.create({
      data: { incidenteId: ID_INCIDENTE_DEMO, codMpio: MUNICIPIOS_DEMO[0].codDane, viaIntake: "TERCERO", baseLicitud: "INTERES_VITAL" },
    });

    const r = await resetearDemo(prisma);
    expect(r.casosEliminados).toBeGreaterThan(40);

    const c = await contarDelDemo();
    expect(c).toMatchObject({ casos: 0, contactos: 0, items: 0, reclamos: 0, hilos: 0, mensajes: 0, revelaciones: 0, zonas: 0 });
    expect(c.usuarios).toBe(2);
    expect(await prisma.organizacion.count({ where: { id: ID_ORG_DEMO } })).toBe(1);
    expect(await prisma.municipio.count({ where: { codDane: { in: MUNICIPIOS_DEMO.map((m) => m.codDane) } } })).toBe(MUNICIPIOS_DEMO.length);
  });

  it("es idempotente: resetear un demo ya vacío elimina 0 y no falla", async () => {
    await resetearDemo(prisma);
    await expect(resetearDemo(prisma)).resolves.toEqual({ casosEliminados: 0 });
  });

  it("NUNCA toca casos de un incidente que no es el demo", async () => {
    await sembrarDemo(prisma, opciones); // garantiza que existan los municipios (FK)
    const otro = await prisma.incidente.create({ data: { nombre: "otro incidente (test demo)", tipo: "OTRO", fase: "CERRADO", esSimulacro: false } });
    try {
      const caso = await prisma.caso.create({
        data: { incidenteId: otro.id, codMpio: MUNICIPIOS_DEMO[0].codDane, viaIntake: "TERCERO", baseLicitud: "INTERES_VITAL" },
      });
      await resetearDemo(prisma);
      expect(await prisma.caso.count({ where: { id: caso.id } })).toBe(1);
    } finally {
      await prisma.caso.deleteMany({ where: { incidenteId: otro.id } });
      await prisma.incidente.delete({ where: { id: otro.id } });
    }
  });

  it("restablecerDemo deja el demo igual que una siembra limpia, sin rastro del visitante", async () => {
    await sembrarDemo(prisma, opciones);
    const limpio = await contarDelDemo();
    await prisma.caso.create({
      data: { incidenteId: ID_INCIDENTE_DEMO, codMpio: MUNICIPIOS_DEMO[1].codDane, viaIntake: "TERCERO", baseLicitud: "INTERES_VITAL" },
    });

    const r = await restablecerDemo(prisma, opciones);
    expect(r.casosEliminados).toBe(limpio.casos + 1);
    expect(await contarDelDemo()).toEqual(limpio);
  });
});
