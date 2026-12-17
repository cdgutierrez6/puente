import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { log } from "../../lib/log";
import { orgAprobada } from "../organizaciones/aprobacion";
import { servicioRelay as servicioRelayDefault } from "../relay/servicio";
import type { ServicioRelay, MotivoRelay } from "../relay/contract";
import { baseAutorizaPii } from "./consentimiento";
import { aadPii, cifradorDeEntorno, descifrarOpcional, type Cifrador } from "./cifrado";
import {
  casoAptoParaContacto,
  type ServicioRevelacion,
  type SolicitudRevelacion,
  type ResultadoRevelacion,
} from "./contract";

/**
 * Revelación de contacto (core/privacy) — deny-by-default.
 *
 * Reglas (PLAN.md §6, §10.bis):
 *  - Solo con un Reclamo ACTIVO del solicitante sobre un item del caso.
 *  - Contacto MEDIADO (proxy) por defecto; DIRECTO solo para orgs VERIFICADA_ALTA.
 *  - Un caso de TERCERO exige verificación humana previa (casoAptoParaContacto).
 *  - Cada revelación se AUDITA (RevelacionContacto). Cosecha (N/hora) → congelar.
 *  - Si la PII ya se purgó (TTL), no se revela.
 * Ninguna otra ruta debe leer `caso_contacto` directamente.
 */

const VENTANA_COSECHA_MIN = 60;
const UMBRAL_COSECHA = 15; // revelaciones por hora y usuario antes de congelar
const ESPERA_TRANSACCION_MS = 10_000; // bajo contención, las revelaciones del mismo actor hacen cola

interface Deps {
  prisma?: PrismaClient;
  ahora?: Date;
  /** Revelaciones por ventana antes de congelar al actor (inyectable para probar el tope). */
  umbralCosecha?: number;
  /** Servicio de relay para abrir el hilo MEDIADO (inyectable para tests). */
  relay?: Pick<ServicioRelay, "abrirHilo">;
  /** Cifrado de PII en reposo; por defecto el de PUENTE (PII_ENC_KEYS). Inyectable para tests. */
  cifrador?: Cifrador;
}

/**
 * Serializa a los actores que comparten cupo: el usuario y su org. Sin esto, 30 peticiones
 * simultáneas leen "0 revelaciones" a la vez y las 30 pasan el tope de 15.
 * Los candados se toman en orden alfabético para que dos transacciones que comparten org pero no
 * usuario no se esperen en círculo (deadlock). Son `xact`: se sueltan solos al cerrar la transacción.
 */
async function serializarPorActor(
  tx: Prisma.TransactionClient,
  usuarioId: string,
  organizacionId: string | null,
): Promise<void> {
  const claves = [`reveal:u:${usuarioId}`, ...(organizacionId ? [`reveal:o:${organizacionId}`] : [])].sort();
  for (const clave of claves) {
    // $executeRaw y no $queryRaw: la función devuelve `void`, que Prisma no sabe deserializar.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${clave}, 0))`;
  }
}

/** Traduce un rechazo del relay al motivo de revelación equivalente (para el caso raro de carrera). */
function motivoRelayARevelacion(m: MotivoRelay): Extract<ResultadoRevelacion, { ok: false }>["motivo"] {
  switch (m) {
    case "RECLAMO_INACTIVO":
    case "SIN_SESION":
      return "SIN_RECLAMO_ACTIVO";
    case "ORG_NO_APROBADA":
      return "NIVEL_INSUFICIENTE";
    case "CONSENTIMIENTO_RETIRADO":
      return "CONSENTIMIENTO_RETIRADO";
    case "CASO_NO_VERIFICADO":
      return "CASO_NO_VERIFICADO";
    case "PII_PURGADA":
      return "PII_PURGADA";
    default:
      return "SIN_RECLAMO_ACTIVO";
  }
}

export function crearServicioRevelacion(deps: Deps = {}): ServicioRevelacion {
  const db = deps.prisma ?? prismaDefault;
  const relay = deps.relay ?? servicioRelayDefault;
  const umbralCosecha = deps.umbralCosecha ?? UMBRAL_COSECHA;
  const cifrador = deps.cifrador ?? cifradorDeEntorno();

  return {
    async revelarContacto(sol: SolicitudRevelacion): Promise<ResultadoRevelacion> {
      const ahora = deps.ahora ?? new Date();

      // 1) Debe existir un reclamo ACTIVO del solicitante sobre un item de ESTE caso.
      const reclamo = await db.reclamo.findFirst({
        where: {
          id: sol.reclamoId,
          estado: "ACTIVO",
          item: { casoId: sol.casoId },
          // El reclamo debe pertenecer al solicitante (su org o su usuario).
          OR: [
            ...(sol.organizacionId ? [{ organizacionId: sol.organizacionId }] : []),
            { usuarioId: sol.usuarioId },
          ],
        },
        select: { id: true, organizacionId: true },
      });
      if (!reclamo) return { ok: false, motivo: "SIN_RECLAMO_ACTIVO" };

      // 2) PII disponible (no purgada por TTL).
      const caso = await db.caso.findUnique({
        where: { id: sol.casoId },
        select: {
          piiPurgadoEn: true,
          baseLicitud: true,
          viaIntake: true,
          estadoVerificacion: true,
          contacto: true,
          consentimiento: { select: { otorgadoEn: true, revocadoEn: true, expiraEn: true } },
        },
      });
      if (!caso || caso.piiPurgadoEn) return { ok: false, motivo: "PII_PURGADA" };

      // 2.bis) La base de licitud debe autorizar el tratamiento AHORA: un auto-reporte cuyo
      // consentimiento fue revocado o EXPIRÓ (aunque la purga aún no corra) no se revela. Falla CERRADO.
      if (!baseAutorizaPii(caso.baseLicitud, caso.consentimiento, ahora)) {
        return { ok: false, motivo: "CONSENTIMIENTO_RETIRADO" };
      }

      // 2.ter) Verificación humana: nadie puede aportar el contacto de un TERCERO y recibir por ello
      // una conversación (o el teléfono) hasta que un coordinador verifique el caso. Va ANTES de
      // auditar: un rechazo no deja fila de revelación ni sesión de relay.
      if (!casoAptoParaContacto(caso)) return { ok: false, motivo: "CASO_NO_VERIFICADO" };

      // 3) La org del reclamo debe seguir APROBADA. Falla CERRADO: si fue revocada (o nunca lo
      //    estuvo) sobre un reclamo residual, NO se revela contacto —ni mediado—. El nivel decide
      //    luego MEDIADO vs DIRECTO. Un reclamo SIN org sólo lo puede crear un actor privilegiado
      //    (puedeOperar exige org aprobada a los no-privilegiados → ver permisos.test.ts), así que
      //    ese caso no necesita gate de nivel aquí.
      const org = reclamo.organizacionId
        ? await db.organizacion.findUnique({
            where: { id: reclamo.organizacionId },
            select: { nivelVerificacion: true },
          })
        : null;
      if (reclamo.organizacionId && (!org || !orgAprobada(org.nivelVerificacion))) {
        return { ok: false, motivo: "NIVEL_INSUFICIENTE" };
      }
      const directo = org?.nivelVerificacion === "VERIFICADA_ALTA";

      // 4) Anti-cosecha + auditoría en UNA transacción serializada por actor. El conteo (usuario Y
      //    org, para que una org con varias cuentas no evada el tope) y el INSERT de auditoría no
      //    pueden separarse: es la fila auditada la que consume el cupo. Si abrir el hilo falla, la
      //    transacción se revierte y no queda auditada una revelación que no ocurrió.
      const desde = new Date(ahora.getTime() - VENTANA_COSECHA_MIN * 60_000);
      const { resultado, conteo } = await db.$transaction(
        async (tx): Promise<{ resultado: ResultadoRevelacion; conteo: number }> => {
          await serializarPorActor(tx, sol.usuarioId, sol.organizacionId);

          const conteo = await tx.revelacionContacto.count({
            where: {
              reveladoEn: { gte: desde },
              OR: [
                { usuarioId: sol.usuarioId },
                ...(sol.organizacionId ? [{ organizacionId: sol.organizacionId }] : []),
              ],
            },
          });
          if (conteo >= umbralCosecha) return { resultado: { ok: false, motivo: "LIMITE_COSECHA" }, conteo };

          const auditar = (tipo: "DIRECTO" | "MEDIADO") =>
            tx.revelacionContacto.create({
              data: {
                casoId: sol.casoId,
                reclamoId: reclamo.id,
                usuarioId: sol.usuarioId,
                organizacionId: reclamo.organizacionId,
                tipoRevelacion: tipo,
                ip: sol.ip,
              },
            });

          if (directo) {
            await auditar("DIRECTO");
            return {
              conteo,
              resultado: {
                ok: true,
                tipo: "DIRECTO",
                // Se descifra SOLO aquí, tras auditar: es el único punto donde el teléfono sale en claro.
                telefono: descifrarOpcional(cifrador, caso.contacto?.telefono, aadPii("caso_contacto", "telefono", sol.casoId)) ?? "",
                direccionExacta: descifrarOpcional(
                  cifrador,
                  caso.contacto?.direccionExacta,
                  aadPii("caso_contacto", "direccionExacta", sol.casoId),
                ),
              },
            };
          }

          // MEDIADO (el "último metro"): abre —o reusa, idempotente— el hilo de relay org↔víctima. La org
          // NUNCA recibe el teléfono crudo; se le entrega la RUTA del hilo en el panel. El canal WEB
          // funciona sin proveedor (pull); WhatsApp es un adaptador tras flag (core/relay + lib/relay).
          const hilo = await relay.abrirHilo({ reclamoId: reclamo.id, ahora, cliente: tx });
          if (!hilo.ok) return { conteo, resultado: { ok: false, motivo: motivoRelayARevelacion(hilo.motivo) } };
          await auditar("MEDIADO");
          return {
            conteo,
            resultado: {
              ok: true,
              tipo: "MEDIADO",
              relaySessionId: hilo.sesionId,
              urlHiloPanel: `/panel/relay/${hilo.sesionId}`,
            },
          };
        },
        { timeout: ESPERA_TRANSACCION_MS, maxWait: ESPERA_TRANSACCION_MS },
      );

      if (!resultado.ok && resultado.motivo === "LIMITE_COSECHA") {
        // Evento de seguridad (OWASP A09): la cosecha no debe ocurrir en silencio.
        log.warn("reveal.posible_cosecha", {
          usuarioId: sol.usuarioId,
          organizacionId: sol.organizacionId,
          conteo,
          ventanaMin: VENTANA_COSECHA_MIN,
        });
      }
      return resultado;
    },
  };
}

export const servicioRevelacion: ServicioRevelacion = crearServicioRevelacion();
