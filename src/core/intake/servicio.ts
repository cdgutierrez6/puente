import { createHash } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { generarToken, derivarTokenSeguimiento, hashToken } from "../../lib/token";
import { getServerEnv } from "../../lib/env";
import { modoActual, type Modo } from "../../lib/modo";
import { motorTriage } from "../triage/orquestador";
import { motorReglas } from "../triage/reglas";
import { calcularPrioridad } from "../triage/prioridad";
import { coarsearGeo } from "../privacy/geo";
import { aadPii, cifradorDeEntorno, cifrarOpcional, type Cifrador } from "../privacy/cifrado";
import { getIncidenteActivo } from "../incidentes/activo";
import { ID_INCIDENTE_DEMO, PREFIJO_EJEMPLO } from "../demo/constantes";
import {
  derivarBaseLicitud,
  calcularTiemposVida,
  calcularTiemposVidaDemo,
  resumenPublicoSeguro,
  tienePii,
} from "./derivar";
import type { EntradaSolicitud } from "./schema";
import { problemasDeSolicitudDemo, MENSAJE_DATOS_EN_DEMO, type ProblemaDemo } from "./demo";

/**
 * Servicio de intake: recibe una solicitud validada, la clasifica (triage) y la persiste de
 * forma ATÓMICA con la PII segregada. Idempotente por clave (la reserva de la clave ocurre
 * DENTRO de la misma transacción que crea el caso → dos peticiones concurrentes con la misma
 * clave no pueden crear dos casos). Nunca deja caer una solicitud (el triage siempre responde).
 */

export type CodigoIntake =
  | "NO_INCIDENTE_ACTIVO"
  | "MUNICIPIO_INVALIDO"
  | "CLAVE_REUSADA"
  | "DATOS_PERSONALES_EN_DEMO";

export class IntakeError extends Error {
  constructor(
    public readonly codigo: CodigoIntake,
    mensaje: string,
    /** Detalle por campo (solo DATOS_PERSONALES_EN_DEMO); nunca contiene el valor recibido. */
    public readonly campos: ProblemaDemo[] = [],
  ) {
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
   * caso y responder en los hilos de relay. En la DB solo vive su hash. Con Idempotency-Key se
   * DERIVA de la clave (HMAC con AUTH_SECRET), así que un reintento devuelve el mismo token; sin
   * clave se genera al azar y se entrega una sola vez. Ausente en reportes de TERCERO.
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
  /** Modo de operación; por defecto el del despliegue (PUENTE_MODO). Inyectable para tests. */
  modo?: Modo;
  /** Cifrado de PII en reposo; por defecto el de PUENTE (PII_ENC_KEYS). Inyectable para tests. */
  cifrador?: Cifrador;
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

/**
 * Token de seguimiento de un reintento idempotente. Se recalcula (HMAC) y se ENTREGA solo si su
 * hash coincide con el del caso: si AUTH_SECRET rotó desde el alta, el recalculado ya no abre el
 * caso y devolverlo sería entregar un enlace muerto — mejor omitirlo y que el cliente lo sepa.
 */
async function reconstruirTokenSeguimiento(
  db: PrismaClient,
  casoId: string,
  key: string,
  via: EntradaSolicitud["viaIntake"],
): Promise<string | undefined> {
  if (via !== "AUTO_REPORTE") return undefined;
  const candidato = derivarTokenSeguimiento(key, getServerEnv().AUTH_SECRET);
  const caso = await db.caso.findUnique({ where: { id: casoId }, select: { seguimientoTokenHash: true } });
  return caso?.seguimientoTokenHash === hashToken(candidato) ? candidato : undefined;
}

async function respuestaIdempotente(
  db: PrismaClient,
  guardada: unknown,
  key: string,
  via: EntradaSolicitud["viaIntake"],
): Promise<ResultadoIntake> {
  const base = guardada as ResultadoIntake;
  const token = await reconstruirTokenSeguimiento(db, base.casoId, key, via);
  return { ...base, idempotente: true, ...(token ? { seguimientoToken: token } : {}) };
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
  const esDemo = (opts.modo ?? modoActual()) === "demo";
  const cifrador = opts.cifrador ?? cifradorDeEntorno();

  // 0) DEMO: se rechaza cualquier dato personal ANTES de tocar la base (0 filas escritas).
  if (esDemo) {
    const problemas = problemasDeSolicitudDemo(input);
    if (problemas.length > 0) {
      throw new IntakeError("DATOS_PERSONALES_EN_DEMO", MENSAJE_DATOS_EN_DEMO, problemas);
    }
  }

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
        return respuestaIdempotente(db, previa.response, key, input.viaIntake);
      }
    }
  }

  // 2) Incidente activo — FUENTE ÚNICA (mismo que el índice de zona y el aviso de simulacro,
  //    evita que un caso caiga en un incidente distinto al que ve el usuario).
  const incidente = await getIncidenteActivo(db);
  if (!incidente) {
    throw new IntakeError("NO_INCIDENTE_ACTIVO", "No hay un incidente activo para recibir solicitudes.");
  }
  // DEMO: un caso de visitante solo puede nacer en EL simulacro de ejemplo, el único que borra el
  // reinicio diario. Con un incidente real (despliegue mal promovido) u otro simulacro activo, se rechaza.
  if (esDemo && (!incidente.esSimulacro || incidente.id !== ID_INCIDENTE_DEMO)) {
    throw new IntakeError(
      "NO_INCIDENTE_ACTIVO",
      "No hay un simulacro activo para recibir solicitudes ficticias.",
    );
  }

  // 3) Municipio válido.
  const municipio = await db.municipio.findUnique({
    where: { codDane: input.codMpio },
    select: { codDane: true },
  });
  if (!municipio) {
    throw new IntakeError("MUNICIPIO_INVALIDO", "El municipio indicado no existe.");
  }

  // 4) Triage (nunca lanza: cae a reglas si la IA no está). En DEMO se usa el motor de reglas
  //    directamente: el texto de un visitante no sale nunca hacia un tercero, haya o no API key.
  const motor = esDemo ? motorReglas : motorTriage;
  const triage = await motor.clasificar({
    texto: input.texto,
    canal: input.canal,
    ubicacionTexto: input.ubicacionTexto,
  });

  // 5) Prioridad determinista.
  const prioridad = calcularPrioridad(triage);

  // 6) Campos derivados (base de licitud, TTLs, geo coarse, resumen público seguro).
  const baseLicitud = derivarBaseLicitud(input.viaIntake);
  const tiempos = esDemo ? calcularTiemposVidaDemo(ahora) : calcularTiemposVida(ahora);
  const geo =
    input.latExacta != null && input.lngExacta != null
      ? coarsearGeo(input.latExacta, input.lngExacta)
      : null;
  // Un caso de visitante sin datos reales se rotula igual que los sembrados: nadie lo confunde en el panel.
  const resumenPublico = esDemo ? `${PREFIJO_EJEMPLO} ${resumenPublicoSeguro(triage)}` : resumenPublicoSeguro(triage);

  // Una necesidad = un ItemDeAyuda. Categorías sin duplicar. El nº de personas se atribuye
  // SOLO al item primario para no sobre-contar personas afectadas al agregar por categoría.
  const categorias = [triage.categoriaPrimaria, ...triage.categoriasSecundarias].filter(
    (c, i, arr) => arr.indexOf(c) === i,
  );

  // Token de seguimiento (magic-link) para el auto-reporte: la víctima podrá seguir su caso y
  // responder en los hilos de relay MEDIADO. Solo el HASH se guarda. Con clave de idempotencia el
  // token es determinista (HMAC): un reintento tras una respuesta perdida lo recupera igual.
  const seguimientoToken =
    input.viaIntake !== "AUTO_REPORTE"
      ? null
      : key
        ? derivarTokenSeguimiento(key, getServerEnv().AUTH_SECRET)
        : generarToken();

  // 7) Persistencia atómica (incluye la reserva de la clave de idempotencia).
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

      // DEMO: nunca se crea la fila de PII (ni siquiera con el texto original).
      if (!esDemo && tienePii({ contacto: input.contacto, latExacta: input.latExacta, texto: input.texto })) {
        await tx.casoContacto.create({
          data: {
            casoId: caso.id,
            nombre: cifrarOpcional(cifrador, input.contacto?.nombre, aadPii("caso_contacto", "nombre", caso.id)),
            telefono: cifrarOpcional(cifrador, input.contacto?.telefono, aadPii("caso_contacto", "telefono", caso.id)),
            direccionExacta: cifrarOpcional(
              cifrador,
              input.contacto?.direccionExacta,
              aadPii("caso_contacto", "direccionExacta", caso.id),
            ),
            // Los Float se conservan (no se retiran sin decisión del dueño); la copia cifrada convive.
            latExacta: input.latExacta ?? null,
            lngExacta: input.lngExacta ?? null,
            ubicacionCifrada:
              cifrador.activo && input.latExacta != null && input.lngExacta != null
                ? cifrador.cifrar(
                    JSON.stringify({ lat: input.latExacta, lng: input.lngExacta }),
                    aadPii("caso_contacto", "ubicacionCifrada", caso.id),
                  )
                : null,
            textoOriginal: cifrarOpcional(cifrador, input.texto, aadPii("caso_contacto", "textoOriginal", caso.id)),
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
      idempotente: false,
      // El plano nunca se persiste (ver resultadoParaGuardar): se adjunta solo a la respuesta.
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
        return respuestaIdempotente(db, ganadora.response, key, input.viaIntake);
      }
    }
    throw err;
  }
}
