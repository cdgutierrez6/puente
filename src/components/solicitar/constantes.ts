/**
 * Constantes del formulario "Pedir ayuda". Una sola fuente de verdad: las usan la validación,
 * el borrador y los componentes (y sus tests), así un límite no puede quedar distinto en dos sitios.
 */

/**
 * Tope del texto en el formulario. El servidor acepta hasta 5000 (solicitudSchema); el formulario
 * es más estricto a propósito: un pedido de auxilio largo es una novela que nadie lee en una
 * emergencia, y el contador "0/2000" le dice a la persona cuánto le queda.
 */
export const MAX_TEXTO = 2000;

/** Mínimo que el servidor exige tras recortar espacios (solicitudSchema.texto.min). */
export const MIN_TEXTO = 3;

/** Desde cuántos caracteres escritos empieza a sugerir municipios el combobox. */
export const MIN_CONSULTA_MUNICIPIO = 2;

/** Cuántas sugerencias muestra como máximo (lista corta = fácil de recorrer con el pulgar). */
export const MAX_SUGERENCIAS = 8;

/** Atajos para empezar a escribir: cada chip añade una frase corta al texto. */
export const ATAJOS = [
  { id: "agua", etiqueta: "Agua", frase: "Necesitamos agua." },
  { id: "comida", etiqueta: "Comida", frase: "Necesitamos comida." },
  { id: "medico", etiqueta: "Médico", frase: "Necesitamos atención médica." },
  { id: "refugio", etiqueta: "Refugio", frase: "Necesitamos un refugio." },
  { id: "rescate", etiqueta: "Rescate", frase: "Necesitamos rescate." },
] as const;

export type Atajo = (typeof ATAJOS)[number];
