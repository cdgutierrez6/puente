import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { orgAprobada } from "../organizaciones/aprobacion";
import { servicioRelay as servicioRelayDefault } from "../relay/servicio";
import type { ServicioRelay, MotivoRelay } from "../relay/contract";
import { baseAutorizaPii } from "./consentimiento";
import { detectarCosecha } from "./geo";
import type {
  ServicioRevelacion,
  SolicitudRevelacion,
  ResultadoRevelacion,
} from "./contract";

/**
 * Revelación de contacto (core/privacy) — deny-by-default.
 *
 * Reglas (PLAN.md §6, §10.bis):
 *  - Solo con un Reclamo ACTIVO del solicitante sobre un item del caso.
 *  - Contacto MEDIADO (proxy) por defecto; DIRECTO solo para orgs VERIFICADA_ALTA.
 *  - Cada revelación se AUDITA (RevelacionContacto). Cosecha (N/hora) → congelar.
 *  - Si la PII ya se purgó (TTL), no se revela.
 * Ninguna otra ruta debe leer `caso_contacto` directamente.
 */

const VENTANA_COSECHA_MIN = 60;
const UMBRAL_COSECHA = 15; // revelaciones por hora y usuario antes de congelar

interface Deps {
  prisma?: PrismaClient;
  ahora?: Date;
  /** Servicio de relay para abrir el hilo MEDIADO (inyectable para tests). */
  relay?: Pick<ServicioRelay, "abrirHilo">;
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
    case "PII_PURGADA":
      return "PII_PURGADA";
    default:
      return "SIN_RECLAMO_ACTIVO";
  }
}

export function crearServicioRevelacion(deps: Deps = {}): ServicioRevelacion {
  const db = deps.prisma ?? prismaDefault;
  const relay = deps.relay ?? servicioRelayDefault;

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

      // 3) Anti-cosecha (rate-limit de auditoría): cuántas revelaciones hizo en la última hora
      //    este usuario Y su organización — así una org con varias cuentas no evade el tope.
      const desde = new Date(ahora.getTime() - VENTANA_COSECHA_MIN * 60_000);
      const recientes = await db.revelacionContacto.findMany({
        where: {
          reveladoEn: { gte: desde },
          OR: [
            { usuarioId: sol.usuarioId },
            ...(sol.organizacionId ? [{ organizacionId: sol.organizacionId }] : []),
          ],
        },
        select: { reveladoEn: true },
      });
      const { congelar, conteoEnVentana } = detectarCosecha(
        recientes.map((r) => r.reveladoEn),
        ahora,
        VENTANA_COSECHA_MIN,
        UMBRAL_COSECHA,
      );
      if (congelar) {
        // Evento de seguridad (OWASP A09): la cosecha no debe ocurrir en silencio.
        console.warn(
          `[reveal] posible cosecha de contactos: usuario=${sol.usuarioId} org=${sol.organizacionId ?? "-"} conteo=${conteoEnVentana}/${VENTANA_COSECHA_MIN}min`,
        );
        return { ok: false, motivo: "LIMITE_COSECHA" };
      }

      // 4) La org del reclamo debe seguir APROBADA. Falla CERRADO: si fue revocada (o nunca lo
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

      // Auditar SIEMPRE una función auxiliar (misma forma para DIRECTO y MEDIADO).
      const auditar = (tipo: "DIRECTO" | "MEDIADO") =>
        db.revelacionContacto.create({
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
          ok: true,
          tipo: "DIRECTO",
          telefono: caso.contacto?.telefono ?? "",
          direccionExacta: caso.contacto?.direccionExacta ?? null,
        };
      }

      // MEDIADO (el "último metro"): abre —o reusa, idempotente— el hilo de relay org↔víctima. La org
      // NUNCA recibe el teléfono crudo; se le entrega la RUTA del hilo en el panel. El canal WEB
      // funciona sin proveedor (pull); WhatsApp es un adaptador tras flag (core/relay + lib/relay).
      const hilo = await relay.abrirHilo({ reclamoId: reclamo.id, ahora });
      if (!hilo.ok) return { ok: false, motivo: motivoRelayARevelacion(hilo.motivo) };
      await auditar("MEDIADO");
      return {
        ok: true,
        tipo: "MEDIADO",
        relaySessionId: hilo.sesionId,
        urlHiloPanel: `/panel/relay/${hilo.sesionId}`,
      };
    },
  };
}

export const servicioRevelacion: ServicioRevelacion = crearServicioRevelacion();
