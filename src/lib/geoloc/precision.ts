/**
 * Honestidad de precisión: única fuente de verdad de los umbrales de ubicación.
 *
 * PORQUÉ: el navegador entrega `coords.accuracy` (radio de incertidumbre en metros). Un pin
 * puntual sobre una lectura de 2 km puede mandar a alguien a la calle equivocada, así que la
 * UI decide QUÉ mostrar según este nivel y nunca dibuja un pin sin su radio.
 * Los umbrales son una PROPUESTA de producto (docs/investigacion-2026-12/02-sos.md §3), no de
 * una norma: si cambian, cambian aquí y los tests de frontera avisan.
 */

/** Hasta este radio (inclusive) la ubicación se llama "precisa". */
export const UMBRAL_PRECISA_M = 50;
/** Hasta este radio (inclusive) se llama "aproximada"; por encima, no se usa. */
export const UMBRAL_APROXIMADA_M = 500;

export type NivelPrecision = "precisa" | "aproximada" | "insuficiente";

/** Qué puede hacer la UI con cada nivel. Derivado del nivel, nunca decidido en la vista. */
export interface PoliticaDeUso {
  /** ¿Se puede dibujar un pin? Siempre acompañado de su círculo de precisión. */
  readonly mostrarPin: boolean;
  /** ¿Se muestra el círculo con el radio? */
  readonly mostrarRadio: boolean;
  /** ¿Se pide al usuario confirmar con una referencia (barrio, tienda, vía)? */
  readonly pedirConfirmacion: boolean;
  /** ¿Se abren los selects país → departamento → municipio como vía principal? */
  readonly caerASelects: boolean;
}

const POLITICA: Readonly<Record<NivelPrecision, PoliticaDeUso>> = {
  precisa: { mostrarPin: true, mostrarRadio: true, pedirConfirmacion: false, caerASelects: false },
  aproximada: { mostrarPin: true, mostrarRadio: true, pedirConfirmacion: true, caerASelects: false },
  insuficiente: { mostrarPin: false, mostrarRadio: false, pedirConfirmacion: false, caerASelects: true },
};

export function politicaDeUso(nivel: NivelPrecision): PoliticaDeUso {
  return POLITICA[nivel];
}

/**
 * Clasifica un radio de precisión en metros.
 * Un dato ausente, no finito o negativo es "insuficiente": ante la duda no se presume precisión.
 */
export function clasificarPrecision(radioM: number | null | undefined): NivelPrecision {
  if (typeof radioM !== "number" || !Number.isFinite(radioM) || radioM < 0) return "insuficiente";
  if (radioM <= UMBRAL_PRECISA_M) return "precisa";
  if (radioM <= UMBRAL_APROXIMADA_M) return "aproximada";
  return "insuficiente";
}

/** Redondea hacia arriba: nunca afirmar un radio menor al real. */
export function radioParaMostrarM(radioM: number): number {
  return Math.ceil(radioM);
}
