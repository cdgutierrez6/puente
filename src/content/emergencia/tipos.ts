/**
 * Modelo versionado de números de emergencia por país (T5.1, informe 04 §2.4).
 *
 * Principio: el número es un DATO con evidencia, no una constante en el código. Un número
 * equivocado es daño directo, así que cada registro declara su confianza y de dónde sale.
 */

/** ISO 3166-1 alpha-2 en mayúsculas ("CO"). El país sale de la ubicación del EVENTO, nunca del idioma. */
export type CodigoPais = string;

export type TipoServicio = "general" | "policia" | "ambulancia" | "bomberos" | "socorro";

export interface ServicioEmergencia {
  tipo: TipoServicio;
  numero: string;
  /** Texto visible, tal como lo nombra la fuente primaria. */
  etiqueta: string;
}

/**
 * alta: curado a mano contra fuente primaria (exige fuentePrimariaUrl y fechaConsulta).
 * media: sin confirmar por una persona (libphonenumber, o fuente oficial leída por un agente). baja/desconocida: no se confía en él.
 */
export type Confianza = "alta" | "media" | "baja" | "desconocida";

export interface EmergencyNumberRecord {
  iso2: CodigoPais;
  /** El que se muestra primero. Debe existir en `servicios`. */
  numeroPrincipal: string;
  servicios: ServicioEmergencia[];
  confianza: Confianza;
  /** Obligatoria con confianza alta. */
  fuentePrimariaUrl?: string;
  /** AAAA-MM-DD. Obligatoria con confianza alta. */
  fechaConsulta?: string;
  /** Quién o qué verificó (persona, informe). */
  verificadoPor?: string;
  /** AAAA-MM-DD; 6 meses después de la consulta. */
  proximaRevision: string;
}

/** Números de respaldo que se ofrecen cuando no hay certeza. Una sola fuente de verdad. */
export const RESPALDO_GLOBAL = ["112", "911"] as const;

/** Meses entre la consulta y la próxima revisión obligatoria. */
export const MESES_REVISION = 6;
