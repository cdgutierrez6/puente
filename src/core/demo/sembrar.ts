import type { Prisma, PrismaClient } from "@prisma/client";
import {
  EMAIL_CONTACTO_ORG_DEMO,
  EMAIL_COORDINADOR_DEMO,
  EMAIL_VOLUNTARIO_DEMO,
  ID_INCIDENTE_DEMO,
  ID_ORG_DEMO,
  NOMBRE_INCIDENTE_DEMO,
  PREFIJO_EJEMPLO,
  idDemo,
} from "./constantes";
import { MUNICIPIOS_DEMO, construirDatosDemo, type DatosDemo } from "./datos";

/**
 * Siembra y reseteo del demo. Idempotente: todo se escribe con `upsert` sobre ids deterministas
 * (ver `idDemo`), así que dos corridas dejan los mismos conteos.
 *
 * No es una sola transacción gigante a propósito: en Neon/pgbouncer una transacción larga agota su
 * tiempo. Cada fase es atómica por sí misma y, al ser idempotente, un fallo a mitad se arregla
 * relanzando el seed (reanudable).
 */

/** Cómputo del índice por zona, inyectado: así este módulo no arrastra `lib/db` ni su validación de env. */
export type CalcularZonas = (db: PrismaClient, ahora: Date, incidenteId: string) => Promise<unknown>;

export interface OpcionesSembrado {
  /** Hash argon2 de DEMO_COORD_PASSWORD; el llamador lo calcula (este módulo no conoce la clave). */
  passwordHash: string;
  calcularZonas: CalcularZonas;
  ahora?: Date;
}

export interface ResumenDemo {
  incidenteId: string;
  casos: number;
  items: number;
  reclamosActivos: number;
  hilos: number;
  zonas: number;
}

export class IncidenteRealActivoError extends Error {
  constructor() {
    super("Hay un incidente REAL activo: no se siembra un simulacro a su lado (un caso real no puede caer en un simulacro).");
    this.name = "IncidenteRealActivoError";
  }
}

/**
 * Invariante do-no-harm (ver core/incidentes/activo.ts): jamás conviven un incidente real y un
 * simulacro activos. Si hay un real, el seed se detiene en lugar de decidir por el operador.
 */
async function exigirSinIncidenteRealActivo(db: PrismaClient): Promise<void> {
  const real = await db.incidente.findFirst({ where: { fase: { not: "CERRADO" }, esSimulacro: false }, select: { id: true } });
  if (real) throw new IncidenteRealActivoError();
}

/** Incidente simulacro del demo (upsert por id). Reabre el incidente si un reseteo previo lo cerró. */
export async function asegurarIncidenteDemo(db: PrismaClient, ahora: Date = new Date()): Promise<string> {
  await exigirSinIncidenteRealActivo(db);
  const datos = {
    nombre: NOMBRE_INCIDENTE_DEMO,
    tipo: "SISMO" as const,
    fase: "AGUDA" as const,
    esSimulacro: true,
    cerradoEn: null,
    descripcion: `${PREFIJO_EJEMPLO} Ejercicio con datos ficticios, sin evento real. La UI lo rotula como SIMULACRO (do-no-harm).`,
  };
  await db.incidente.upsert({
    where: { id: ID_INCIDENTE_DEMO },
    create: { id: ID_INCIDENTE_DEMO, iniciadoEn: ahora, ...datos },
    update: datos,
  });
  return ID_INCIDENTE_DEMO;
}

async function sembrarBase(db: PrismaClient, passwordHash: string, ahora: Date): Promise<void> {
  const codigosMpio = MUNICIPIOS_DEMO.map((m) => m.codDane);
  const departamentos = [...new Map(MUNICIPIOS_DEMO.map((m) => [m.codDepto, m.nombreDepto])).entries()];

  await db.$transaction([
    // La geografía real (seed:geo) manda: si ya existe no se toca; solo se completa el centroide
    // faltante, que es lo que necesita el mapa.
    ...departamentos.map(([codDane, nombre]) => db.departamento.upsert({ where: { codDane }, create: { codDane, nombre }, update: {} })),
    ...MUNICIPIOS_DEMO.map((m) =>
      db.municipio.upsert({
        where: { codDane: m.codDane },
        create: { codDane: m.codDane, codDepto: m.codDepto, nombre: m.nombre, tipo: "MUNICIPIO", lat: m.lat, lng: m.lng },
        update: {},
      }),
    ),
    ...MUNICIPIOS_DEMO.map((m) => db.municipio.updateMany({ where: { codDane: m.codDane, lat: null }, data: { lat: m.lat, lng: m.lng } })),
    // Nivel BASICA siempre, también al re-sembrar: el demo nunca opera con contacto directo.
    db.organizacion.upsert({
      where: { id: ID_ORG_DEMO },
      create: {
        id: ID_ORG_DEMO,
        nombre: `Cruz de Ayuda (ejemplo)`,
        nivelVerificacion: "BASICA",
        acuerdoDatosAceptadoEn: ahora,
        contactoEmail: EMAIL_CONTACTO_ORG_DEMO,
        zonaCoberturaCodMpio: codigosMpio,
      },
      update: { nivelVerificacion: "BASICA", zonaCoberturaCodMpio: codigosMpio, contactoEmail: EMAIL_CONTACTO_ORG_DEMO },
    }),
    db.ofertaAyuda.upsert({
      where: { id: idDemo("oferta:refugio-alimentos") },
      create: {
        id: idDemo("oferta:refugio-alimentos"),
        organizacionId: ID_ORG_DEMO,
        categorias: ["REFUGIO", "ALIMENTOS", "AGUA_POTABLE"],
        descripcion: `${PREFIJO_EJEMPLO} Refugio temporal, alimentos y agua para familias.`,
        zonaCodMpio: codigosMpio,
      },
      update: { organizacionId: ID_ORG_DEMO, zonaCodMpio: codigosMpio, activa: true },
    }),
    // La contraseña se refresca en cada corrida: rotar DEMO_COORD_PASSWORD y re-sembrar la cambia.
    usuario(db, "coordinador", EMAIL_COORDINADOR_DEMO, `${PREFIJO_EJEMPLO} Coordinador de ejemplo`, "COORDINADOR", passwordHash),
    usuario(db, "voluntario", EMAIL_VOLUNTARIO_DEMO, `${PREFIJO_EJEMPLO} Voluntario de ejemplo`, "VOLUNTARIO", passwordHash),
  ]);
}

function usuario(db: PrismaClient, clave: string, email: string, nombre: string, rol: "COORDINADOR" | "VOLUNTARIO", passwordHash: string) {
  return db.user.upsert({
    where: { email },
    create: { id: idDemo(`usuario:${clave}`), email, nombre, rol, passwordHash, organizacionId: ID_ORG_DEMO },
    // `rol` y `organizacionId` se re-imponen: el usuario de ejemplo no puede quedar promovido ni suelto.
    update: { nombre, rol, passwordHash, organizacionId: ID_ORG_DEMO, suspendidoEn: null },
  });
}

async function sembrarCasos(db: PrismaClient, datos: DatosDemo, incidenteId: string): Promise<void> {
  await db.$transaction(
    datos.casos.flatMap((c) => {
      const comun = {
        incidenteId,
        codMpio: c.codMpio,
        geoCoarse: c.geoCoarse,
        viaIntake: c.viaIntake,
        baseLicitud: c.baseLicitud,
        canal: "WEB" as const,
        estadoVerificacion: c.estadoVerificacion,
        prioridad: c.prioridad,
        prioridadNivel: c.prioridadNivel,
        resumenPublico: c.resumenPublico,
        creadoEn: c.creadoEn,
        lastVerifiedAt: c.lastVerifiedAt,
        caducaEn: c.caducaEn,
        // Los casos del demo no caducan por PII: el cron de purga barre lo que lleva `caducaPiiAt`
        // (los casos creados por visitantes) y no debe llevarse los ejemplos.
        caducaPiiAt: null,
        piiPurgadoEn: null,
        seguimientoTokenHash: c.seguimientoTokenHash,
      };
      const contacto = { ...c.contacto };
      const operaciones: Prisma.PrismaPromise<unknown>[] = [
        db.caso.upsert({ where: { id: c.id }, create: { id: c.id, ...comun }, update: comun }),
        db.casoContacto.upsert({ where: { casoId: c.id }, create: { casoId: c.id, ...contacto }, update: contacto }),
      ];
      if (c.consentimiento) {
        operaciones.push(
          db.consentimiento.upsert({
            where: { casoId: c.id },
            create: { casoId: c.id, ...c.consentimiento, revocadoEn: null },
            update: { ...c.consentimiento, revocadoEn: null },
          }),
        );
      }
      return operaciones;
    }),
  );

  await db.$transaction(
    datos.items.map((i) => {
      const comun = {
        categoria: i.categoria,
        estado: i.estado,
        urgencia: i.urgencia,
        numeroPersonas: i.numeroPersonas,
        descripcion: i.descripcion,
        // Honesto: en demo no hay IA; el triaje de los ejemplos es el determinista por reglas.
        fuenteTriage: "REGLAS" as const,
        confianzaTriage: "MEDIA" as const,
        flagNinos: i.flags.ninos,
        flagAdultosMayores: i.flags.adultosMayores,
        flagDiscapacidad: i.flags.discapacidad,
        flagEmbarazadas: i.flags.embarazadas,
        flagHeridos: i.flags.heridos,
        flagAtrapados: i.flags.atrapados,
        creadoEn: i.creadoEn,
        lastVerifiedAt: i.creadoEn,
        caducaEn: i.caducaEn,
      };
      return db.itemDeAyuda.upsert({ where: { id: i.id }, create: { id: i.id, casoId: i.casoId, ...comun }, update: comun });
    }),
  );
}

async function sembrarCoordinacion(db: PrismaClient, datos: DatosDemo): Promise<void> {
  const coordinadorId = idDemo("usuario:coordinador");

  const operaciones = [
    ...datos.reclamos.map((r) => {
      const comun = {
        reclamantePor: "ORGANIZACION" as const,
        organizacionId: ID_ORG_DEMO,
        usuarioId: coordinadorId,
        estado: r.estado,
        revelaPii: false,
        reclamadoEn: r.reclamadoEn,
        liberadoEn: null,
        completadoEn: r.completadoEn,
      };
      return db.reclamo.upsert({ where: { id: r.id }, create: { id: r.id, itemId: r.itemId, ...comun }, update: comun });
    }),
    ...datos.hilos.flatMap((h) => {
      const comun = {
        reclamoId: h.reclamoId,
        casoId: h.casoId,
        organizacionId: ID_ORG_DEMO,
        canal: "WEB" as const,
        estado: h.estado,
        // Copia congelada del incidente (hard-block de canales externos en simulacro).
        esSimulacro: true,
        expiraEn: h.expiraEn,
        cerradaEn: h.cerradaEn,
        motivoCierre: h.motivoCierre,
      };
      return [
        db.relaySession.upsert({ where: { id: h.id }, create: { id: h.id, creadaEn: h.creadaEn, ...comun }, update: comun }),
        ...h.mensajes.map((m) => {
          const cuerpo = {
            sessionId: h.id,
            emisor: m.emisor,
            emisorUsuarioId: m.emisor === "ORG" ? coordinadorId : null,
            cuerpo: m.cuerpo,
            estadoEntrega: "ENTREGADO" as const,
            creadoEn: m.creadoEn,
          };
          return db.relayMessage.upsert({ where: { id: m.id }, create: { id: m.id, ...cuerpo }, update: cuerpo });
        }),
      ];
    }),
  ];
  await db.$transaction(operaciones);

  // Una revelación MEDIADA auditada para el reclamo activo (sin IP: no hay visitante detrás).
  const activo = datos.reclamos.find((r) => r.estado === "ACTIVO")!;
  const casoActivoId = datos.items.find((i) => i.id === activo.itemId)!.casoId;
  const idRevelacion = idDemo("revelacion:activo");
  await db.revelacionContacto.upsert({
    where: { id: idRevelacion },
    create: { id: idRevelacion, casoId: casoActivoId, reclamoId: activo.id, usuarioId: coordinadorId, organizacionId: ID_ORG_DEMO, tipoRevelacion: "MEDIADO", reveladoEn: activo.reclamadoEn },
    update: { reclamoId: activo.id, tipoRevelacion: "MEDIADO" },
  });
}

async function contarResumen(db: PrismaClient, incidenteId: string): Promise<ResumenDemo> {
  const [casos, items, reclamosActivos, hilos, zonas] = await Promise.all([
    db.caso.count({ where: { incidenteId } }),
    db.itemDeAyuda.count({ where: { caso: { incidenteId } } }),
    db.reclamo.count({ where: { estado: "ACTIVO", item: { caso: { incidenteId } } } }),
    db.relaySession.count({ where: { caso: { incidenteId } } }),
    db.zonaVulnerabilidad.count({ where: { incidenteId } }),
  ]);
  return { incidenteId, casos, items, reclamosActivos, hilos, zonas };
}

/** Siembra (o refresca) todo el demo. Idempotente. */
export async function sembrarDemo(db: PrismaClient, opciones: OpcionesSembrado): Promise<ResumenDemo> {
  const ahora = opciones.ahora ?? new Date();
  const incidenteId = await asegurarIncidenteDemo(db, ahora);
  const datos = construirDatosDemo(ahora);

  await sembrarBase(db, opciones.passwordHash, ahora);
  await sembrarCasos(db, datos, incidenteId);
  await sembrarCoordinacion(db, datos);
  await opciones.calcularZonas(db, ahora, incidenteId);

  return contarResumen(db, incidenteId);
}

/**
 * Borra TODOS los casos del incidente demo (los sembrados y los que dejaron los visitantes) con
 * sus dependientes por cascada: contacto, consentimiento, items, reclamos, hilos, revelaciones.
 * Idempotente: sin casos devuelve 0. Solo actúa sobre un incidente marcado SIMULACRO, así que no
 * puede tocar casos reales ni por error de id. No borra usuarios, org ni geografía.
 */
export async function resetearDemo(db: PrismaClient): Promise<{ casosEliminados: number }> {
  const { count } = await db.caso.deleteMany({ where: { incidenteId: ID_INCIDENTE_DEMO, incidente: { esSimulacro: true } } });
  await db.zonaVulnerabilidad.deleteMany({ where: { incidenteId: ID_INCIDENTE_DEMO, incidente: { esSimulacro: true } } });
  return { casosEliminados: count };
}

/** Reseteo + siembra: deja el demo como recién instalado, sin rastro de los visitantes. */
export async function restablecerDemo(db: PrismaClient, opciones: OpcionesSembrado): Promise<ResumenDemo & { casosEliminados: number }> {
  // Antes de borrar: si hay un incidente real, `sembrarDemo` se negaría DESPUÉS de vaciar el demo
  // (un reinicio nocturno desatendido lo dejaría vacío). Se falla primero y sin tocar nada.
  await exigirSinIncidenteRealActivo(db);
  const { casosEliminados } = await resetearDemo(db);
  const resumen = await sembrarDemo(db, opciones);
  return { ...resumen, casosEliminados };
}
