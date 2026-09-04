/**
 * Vigencia del consentimiento (Ley 1581, Art. 8/9). FUENTE ÚNICA compartida por el reveal de
 * contacto y el relay MEDIADO.
 *
 * Un caso de AUTO_REPORTE cuyo consentimiento fue REVOCADO o EXPIRÓ ya no autoriza tratar su PII,
 * aunque el barrido de purga (caducaPiiAt) todavía no haya corrido — la EXPIRACIÓN sin purga era un
 * hueco: `revocarConsentimiento` purga de inmediato, pero un consentimiento que simplemente venció
 * dejaba la PII revelable hasta el cron. Este helper cierra ese gap en el punto de decisión.
 *
 * Los reportes de TERCERO se tratan por INTERES_VITAL (riesgo de vida) → no dependen de consentimiento.
 */

import type { BaseLicitud } from "../domain/enums";

export interface EstadoConsentimiento {
  otorgadoEn: Date | null;
  revocadoEn: Date | null;
  expiraEn: Date | null;
}

/** ¿El consentimiento está vigente? Otorgado ∧ no revocado ∧ no expirado. Falla CERRADO si falta. */
export function consentimientoVigente(consent: EstadoConsentimiento | null | undefined, ahora: Date): boolean {
  if (!consent || !consent.otorgadoEn) return false;
  if (consent.revocadoEn) return false;
  if (consent.expiraEn && consent.expiraEn <= ahora) return false;
  return true;
}

/**
 * ¿La base de licitud autoriza tratar la PII del caso AHORA?
 * - INTERES_VITAL (reporte de tercero, riesgo de vida): sí, sin consentimiento.
 * - CONSENTIMIENTO (auto-reporte): sólo si el consentimiento está vigente.
 */
export function baseAutorizaPii(
  base: BaseLicitud,
  consent: EstadoConsentimiento | null | undefined,
  ahora: Date,
): boolean {
  if (base === "INTERES_VITAL") return true;
  return consentimientoVigente(consent, ahora);
}
