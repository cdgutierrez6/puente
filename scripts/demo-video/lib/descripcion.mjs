// @ts-check
/** Texto del .descripcion.txt de cada video. Puro: lo que se declara al publicar vive en un solo lugar. */
import { AVISO_VOZ, VOZ } from "./config.mjs";

/**
 * Declaración de lo que ESE capítulo tapa en pantalla. Vacío si no tapa nada (no se afirma lo que no pasó).
 * @param {readonly string[]} oculta
 */
export function avisoOcultos(oculta) {
  if (!oculta.length) return "";
  return `En esta grabación se ocultaron algunos elementos de la pantalla (${oculta.join("; ")}) para que cada video se centre en su tema; la app real los muestra.\n`;
}

/**
 * @param {string} titulo
 * @param {readonly string[]} [oculta] lo que declara el capítulo en su campo `oculta`
 * @param {string} [aviso] franja superior del capítulo
 */
export function textoDescripcion(titulo, oculta = [], aviso = AVISO_VOZ) {
  return (
    `${titulo}\n\n` +
    `${aviso}. La narración es voz sintética (edge-tts, ${VOZ.nombre}); no es una persona real.\n` +
    avisoOcultos(oculta) +
    `Sin música.\n`
  );
}
