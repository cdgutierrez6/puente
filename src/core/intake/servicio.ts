import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { motorTriage } from "../triage/orquestador";
import { calcularPrioridad } from "../triage/prioridad";
import { coarsearGeo } from "../privacy/geo";
import {
  derivarBaseLicitud,
  calcularTiemposVida,
  resumenPublicoSeguro,
  tienePii,
} from "./derivar";
import type { EntradaSolicitud } from "./schema";

/**
 * Servicio de intake: recibe una solicitud validada, la clasifica (triage) y la persiste de
 * forma ATÓMICA con la PII segregada. Idempotente por clave. Nunca deja caer una solicitud
 * (el triage siempre responde vía fallback por reglas).
 */

export type CodigoIntake = "NO_INCIDENTE_ACTIVO" | "MUNICIPIO_INVALIDO";

export class IntakeError extends Error {
  constructor(public readonly codigo: CodigoIntake, mensaje: string) {
    super(mensaje);
    this.name = "IntakeError";
  }
}

export interface ResultadoIntake {
  casoId: string;
  prioridadNivel: string;
  categorias: string[];
  fuenteTriage: string;
  idempotente: boolean;
}

const FINALIDAD_CONSENTIMIENTO = "Coordinación de ayuda ante desastre";
const POLITICA_VERSION = "1.0";

interface Opciones {
  idempotencyKey?: string | null;
  ip?: string | null;
  prisma?: PrismaClient;
  ahora?: Date;
}

export async function registrarSolicitud(
  input: EntradaSolicitud,
  opts: Opciones = {},
): Promise<ResultadoIntake> {
  const db = opts.prisma ?? prismaDefault;
  const ahora = opts.ahora ?? new Date();

  // 1) Idempotencia: si ya procesamos esta clave, devolvemos la respuesta previa (no re-ejecutamos).
  if (opts.idempotencyKey) {
    const previa = await db.idempotencyKey.findUnique({ where: { key: opts.idempotencyKey } });
    if (previa?.response) {
      return { ...(previa.response as unknown as ResultadoIntake), idempotente: true };
    }
  }

  // 2) Incidente activo (el más reciente no cerrado).
  const incidente = await db.incidente.findFirst({
    where: { fase: { not: "CERRADO" } },
    orderBy: { iniciadoEn: "desc" },
    select: { id: true },
  });
  if (!incidente) {
    throw new IntakeError("NO_INCIDENTE_ACTIVO", "No hay un incidente activo para recibir solicitudes.");
  }

  // 3) Municipio válido.
  const municipio = await db.municipio.findUnique({
    where: { codDane: input.codMpio },
    select: { codDane: true },
  });
  if (!municipio) {
    throw new IntakeError("MUNICIPIO_INVALIDO", "El municipio indicado no existe.");
  }

  // 4) Triage (nunca lanza: cae a reglas si la IA no está).
  const triage = await motorTriage.clasificar({
    texto: input.texto,
    canal: input.canal,
    ubicacionTexto: input.ubicacionTexto,
  });

  // 5) Prioridad determinista.
  const prioridad = calcularPrioridad(triage);

  // 6) Campos derivados (base de licitud, TTLs, geo coarse, resumen público seguro).
  const baseLicitud = derivarBaseLicitud(input.viaIntake);
  const tiempos = calcularTiemposVida(ahora);
  const geo =
    input.latExacta != null && input.lngExacta != null
      ? coarsearGeo(input.latExacta, input.lngExacta)
      : null;
  const resumenPublico = resumenPublicoSeguro(triage);

  // Categorías → un ItemDeAyuda por cada una (primaria + secundarias, sin duplicar).
  const categorias = [triage.categoriaPrimaria, ...triage.categoriasSecundarias].filter(
    (c, i, arr) => arr.indexOf(c) === i,
  );

  // 7) Persistencia atómica.
  const casoId = await db.$transaction(async (tx) => {
    const caso = await tx.caso.create({
      data: {
        incidenteId: incidente.id,
        codMpio: input.codMpio,
        geoCoarse: geo?.geoCoarse ?? null,
        viaIntake: input.viaIntake,
        baseLicitud,
        canal: input.canal,
        prioridad: prioridad.score,
        prioridadNivel: prioridad.nivel,
        resumenPublico,
        caducaEn: tiempos.caducaEn,
        caducaPiiAt: tiempos.caducaPiiAt,
      },
      select: { id: true },
    });

    // PII segregada (incluye el texto libre crudo).
    if (tienePii({ contacto: input.contacto, latExacta: input.latExacta, texto: input.texto })) {
      await tx.casoContacto.create({
        data: {
          casoId: caso.id,
          nombre: input.contacto?.nombre ?? null,
          telefono: input.contacto?.telefono ?? null,
          direccionExacta: input.contacto?.direccionExacta ?? null,
          latExacta: input.latExacta ?? null,
          lngExacta: input.lngExacta ?? null,
          textoOriginal: input.texto,
        },
      });
    }

    // Consentimiento solo en AUTO_REPORTE (en TERCERO la base es interés vital).
    if (input.viaIntake === "AUTO_REPORTE") {
      await tx.consentimiento.create({
        data: {
          casoId: caso.id,
          finalidad: FINALIDAD_CONSENTIMIENTO,
          politicaVersion: POLITICA_VERSION,
          otorgadoEn: ahora,
          expiraEn: tiempos.caducaPiiAt,
        },
      });
    }

    // Un item por necesidad detectada.
    await tx.itemDeAyuda.createMany({
      data: categorias.map((categoria, idx) => ({
        casoId: caso.id,
        categoria,
        categoriasSecundarias: idx === 0 ? triage.categoriasSecundarias : [],
        urgencia: triage.urgencia,
        numeroPersonas: triage.numeroPersonas,
        descripcion: resumenPublico,
        fuenteTriage: triage.fuente,
        confianzaTriage: triage.confianza,
        flagNinos: triage.flags.ninos,
        flagAdultosMayores: triage.flags.adultosMayores,
        flagDiscapacidad: triage.flags.discapacidad,
        flagEmbarazadas: triage.flags.embarazadas,
        flagHeridos: triage.flags.heridos,
        flagAtrapados: triage.flags.atrapados,
      })),
    });

    return caso.id;
  });

  const resultado: ResultadoIntake = {
    casoId,
    prioridadNivel: prioridad.nivel,
    categorias,
    fuenteTriage: triage.fuente,
    idempotente: false,
  };

  // 8) Guardar respuesta idempotente (fuera de la tx de negocio; su ausencia no invalida el caso).
  if (opts.idempotencyKey) {
    await db.idempotencyKey
      .create({
        data: {
          key: opts.idempotencyKey,
          response: resultado as unknown as Prisma.InputJsonValue,
        },
      })
      .catch(() => {
        /* choque de clave concurrente: otra petición idéntica ganó; no es error de negocio */
      });
  }

  return resultado;
}
