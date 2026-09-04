import { createHash } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { generarToken, hashToken } from "../../lib/token";
import { motorTriage } from "../triage/orquestador";
import { calcularPrioridad } from "../triage/prioridad";
import { coarsearGeo } from "../privacy/geo";
import { getIncidenteActivo } from "../incidentes/activo";
import {
  derivarBaseLicitud,
  calcularTiemposVida,
  resumenPublicoSeguro,
  tienePii,
} from "./derivar";
import type { EntradaSolicitud } from "./schema";

/**
 * Servicio de intake: recibe una solicitud validada, la clasifica (triage) y la persiste de
 * forma ATÓMICA con la PII segregada. Idempotente por clave (la reserva de la clave ocurre
 * DENTRO de la misma transacción que crea el caso → dos peticiones concurrentes con la misma
 * clave no pueden crear dos casos). Nunca deja caer una solicitud (el triage siempre responde).
 */

export type CodigoIntake = "NO_INCIDENTE_ACTIVO" | "MUNICIPIO_INVALIDO" | "CLAVE_REUSADA";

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
  /**
   * Token de SEGUIMIENTO (magic-link) para el auto-reporte: la víctima lo guarda para seguir su
   * caso y responder en los hilos de relay. Se devuelve UNA vez en la respuesta viva y NO se
   * persiste en la respuesta idempotente (en la DB solo vive su hash). Ausente en reportes de TERCERO.
   */
  seguimientoToken?: string;
}

const FINALIDAD_CONSENTIMIENTO = "Coordinación de ayuda ante desastre";
const POLITICA_VERSION = "1.0";

interface Opciones {
  idempotencyKey?: string | null;
  ip?: string | null;
  prisma?: PrismaClient;
  ahora?: Date;
}

/** Hash estable del contenido semántico de la solicitud (para detectar reuso de clave con otro cuerpo). */
function hashCuerpo(input: EntradaSolicitud): string {
  const semantico = {
    texto: input.texto,
    codMpio: input.codMpio,
    viaIntake: input.viaIntake,
    contacto: input.contacto ?? null,
    latExacta: input.latExacta ?? null,
    lngExacta: input.lngExacta ?? null,
  };
  return createHash("sha256").update(JSON.stringify(semantico)).digest("hex");
}

function esViolacionUnica(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

export async function registrarSolicitud(
  input: EntradaSolicitud,
  opts: Opciones = {},
): Promise<ResultadoIntake> {
  const db = opts.prisma ?? prismaDefault;
  const ahora = opts.ahora ?? new Date();
  const key = opts.idempotencyKey || null;
  const bodyHash = key ? hashCuerpo(input) : null;

  // 1) Idempotencia (pre-check): si la clave ya existe, devolvemos la respuesta previa.
  //    Si el cuerpo difiere, es un reuso peligroso (una 2ª emergencia con la misma clave) → 409.
  if (key) {
    const previa = await db.idempotencyKey.findUnique({ where: { key } });
    if (previa) {
      if (previa.bodyHash && bodyHash && previa.bodyHash !== bodyHash) {
        throw new IntakeError(
          "CLAVE_REUSADA",
          "La clave de idempotencia ya se usó con datos distintos.",
        );
      }
      if (previa.response) {
        return { ...(previa.response as unknown as ResultadoIntake), idempotente: true };
      }
    }
  }

  // 2) Incidente activo — FUENTE ÚNICA (mismo que el índice de zona y el aviso de simulacro,
  //    evita que un caso caiga en un incidente distinto al que ve el usuario).
  const incidente = await getIncidenteActivo(db);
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

  // Una necesidad = un ItemDeAyuda. Categorías sin duplicar. El nº de personas se atribuye
  // SOLO al item primario para no sobre-contar personas afectadas al agregar por categoría.
  const categorias = [triage.categoriaPrimaria, ...triage.categoriasSecundarias].filter(
    (c, i, arr) => arr.indexOf(c) === i,
  );

  // Token de seguimiento (magic-link) para el auto-reporte: la víctima podrá seguir su caso y
  // responder en los hilos de relay MEDIADO. Solo el HASH se guarda; el plano se devuelve una vez.
  const seguimientoToken = input.viaIntake === "AUTO_REPORTE" ? generarToken() : null;

  // 7) Persistencia atómica (incluye la reserva de la clave de idempotencia).
  let idempotente = false;
  try {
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
          seguimientoTokenHash: seguimientoToken ? hashToken(seguimientoToken) : null,
        },
        select: { id: true },
      });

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

      await tx.itemDeAyuda.createMany({
        data: categorias.map((categoria, idx) => ({
          casoId: caso.id,
          categoria,
          // Cada categoría es su propio item → no se replica el arreglo de secundarias.
          categoriasSecundarias: [],
          urgencia: triage.urgencia,
          // El conteo de personas vive solo en el item primario (evita doble conteo).
          numeroPersonas: idx === 0 ? triage.numeroPersonas : null,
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

      // Reserva de la clave DENTRO de la tx: si otra petición concurrente ya la insertó,
      // este create lanza P2002 y toda la tx (incluido el caso) se revierte → sin duplicado.
      if (key) {
        const resultadoParaGuardar: ResultadoIntake = {
          casoId: caso.id,
          prioridadNivel: prioridad.nivel,
          categorias,
          fuenteTriage: triage.fuente,
          idempotente: false,
        };
        await tx.idempotencyKey.create({
          data: { key, bodyHash, response: resultadoParaGuardar as unknown as Prisma.InputJsonValue },
        });
      }

      return caso.id;
    });

    return {
      casoId,
      prioridadNivel: prioridad.nivel,
      categorias,
      fuenteTriage: triage.fuente,
      idempotente,
      // Solo en la respuesta VIVA (el plano nunca se persiste; ver resultadoParaGuardar).
      ...(seguimientoToken ? { seguimientoToken } : {}),
    };
  } catch (err) {
    // Carrera de idempotencia: otra petición idéntica ganó. Devolvemos SU respuesta (un solo caso).
    if (key && esViolacionUnica(err)) {
      const ganadora = await db.idempotencyKey.findUnique({ where: { key } });
      if (ganadora?.response) {
        // Mismo guard que el pre-check, pero en la rama del PERDEDOR concurrente: si el cuerpo
        // difiere, es reuso peligroso (dos emergencias distintas con la misma clave en paralelo)
        // → 409, no devolver silenciosamente el caso del otro.
        if (ganadora.bodyHash && bodyHash && ganadora.bodyHash !== bodyHash) {
          throw new IntakeError(
            "CLAVE_REUSADA",
            "La clave de idempotencia ya se usó con datos distintos.",
          );
        }
        idempotente = true;
        return { ...(ganadora.response as unknown as ResultadoIntake), idempotente };
      }
    }
    throw err;
  }
}
