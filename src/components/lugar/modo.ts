/**
 * Cuándo basta un <select> nativo y cuándo hace falta buscar escribiendo.
 *
 * Por qué: el select nativo es lo más accesible y fiable en un teléfono barato (lo resuelve el
 * sistema, con su propio teclado/rueda), pero con cientos de filas obliga a desplazarse mucho. El
 * informe 10 fija el corte en ~50 opciones; esta es la ÚNICA fuente de verdad de ese número.
 */
export const UMBRAL_SELECT_NATIVO = 50;

/** Cuántas sugerencias se dibujan a la vez en el combobox (la lista es corta a propósito: 320 px). */
export const MAX_SUGERENCIAS_LUGAR = 8;

export type ModoSelector = "select" | "combobox";

/** Hasta `umbral` opciones (inclusive) → select nativo. Más → combobox con filtro. */
export function modoSelector(cantidadOpciones: number, umbral: number = UMBRAL_SELECT_NATIVO): ModoSelector {
  return cantidadOpciones <= umbral ? "select" : "combobox";
}
