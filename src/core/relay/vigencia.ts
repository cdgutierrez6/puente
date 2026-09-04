import type { EstadoReclamo, NivelVerificacionOrg } from "@prisma/client";
import type { BaseLicitud } from "../domain/enums";
import { orgAprobada } from "../organizaciones/aprobacion";
import { baseAutorizaPii, type EstadoConsentimiento } from "../privacy/consentimiento";
import type { MotivoRelay } from "./contract";

/**
 * VIGENCIA del hilo de relay — el guardrail fusionado. Puro y testeable.
 *
 * Se RECALCULA contra la fuente de verdad, NUNCA se lee de `session.estado` (que es sólo un cache).
 * La usan abrir/enviar y la LECTURA de la org (listarMensajesOrg) — así una sesión ABIERTA huérfana,
 * o una org REVOCADA, no filtran el historial. La lectura de la VÍCTIMA sobre su propio caso usa un
 * gate más laxo (sólo PII purgada + consentimiento, en el servicio), porque puede ver su historial
 * aunque el reclamo se haya cerrado. Falla CERRADO.
 */
export interface ContextoVigencia {
  reclamoEstado: EstadoReclamo;
  /** Nivel de la org dueña del reclamo; null si el reclamante no tiene org (voluntario privilegiado). */
  orgNivel: NivelVerificacionOrg | null;
  /** El reclamante es COORDINADOR/ADMIN (opera sin depender de aprobación de org). */
  esPrivilegiado: boolean;
  piiPurgadoEn: Date | null;
  base: BaseLicitud;
  consent: EstadoConsentimiento | null;
  /** Tope de vida de la sesión; null al abrir (aún no existe). */
  sessionExpiraEn: Date | null;
}

/** Motivos por los que un hilo no está vigente (subconjunto de MotivoRelay). */
export type MotivoNoVigente = Extract<
  MotivoRelay,
  "RECLAMO_INACTIVO" | "ORG_NO_APROBADA" | "PII_PURGADA" | "CONSENTIMIENTO_RETIRADO" | "SESION_EXPIRADA"
>;

export type ResultadoVigencia = { vigente: true } | { vigente: false; motivo: MotivoNoVigente };

/**
 * El hilo está vigente sii TODO se cumple (orden de evaluación = do-no-harm primero):
 *   reclamo ACTIVO ∧ (privilegiado ∨ org aprobada) ∧ PII no purgada ∧ base autoriza PII ∧ sesión no expirada.
 */
export function evaluarVigencia(ctx: ContextoVigencia, ahora: Date): ResultadoVigencia {
  if (ctx.reclamoEstado !== "ACTIVO") return { vigente: false, motivo: "RECLAMO_INACTIVO" };

  const orgOk = ctx.esPrivilegiado || (ctx.orgNivel != null && orgAprobada(ctx.orgNivel));
  if (!orgOk) return { vigente: false, motivo: "ORG_NO_APROBADA" };

  if (ctx.piiPurgadoEn) return { vigente: false, motivo: "PII_PURGADA" };

  if (!baseAutorizaPii(ctx.base, ctx.consent, ahora)) {
    return { vigente: false, motivo: "CONSENTIMIENTO_RETIRADO" };
  }

  if (ctx.sessionExpiraEn && ctx.sessionExpiraEn <= ahora) {
    return { vigente: false, motivo: "SESION_EXPIRADA" };
  }

  return { vigente: true };
}
