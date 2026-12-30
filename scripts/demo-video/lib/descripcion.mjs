// @ts-check
/** Texto del .descripcion.txt de cada video. Puro: lo que se declara al publicar vive en un solo lugar. */
import { AVISO_VOZ, VOZ } from "./config.mjs";

/** Va en TODOS los videos: quien lea la descripción no puede creer que Puente ya atiende. */
export const AVISO_EMERGENCIAS = "Puente aún no atiende emergencias reales: si estás en peligro, llama al número de emergencias local (123 en Colombia).";

/** Prefijo del título de una escena cuya función aún no está desplegada; de ahí sale la lista de la descripción. */
const POR_PUBLICAR = "Por publicar: ";

/**
 * @param {ReadonlyArray<{ titulo?: string }>} escenas
 * @returns {string} vacío si el capítulo no muestra nada sin desplegar
 */
export function avisoPorPublicar(escenas) {
  const funciones = escenas.flatMap((e) => (e.titulo?.startsWith(POR_PUBLICAR) ? [e.titulo.slice(POR_PUBLICAR.length)] : []));
  if (!funciones.length) return "";
  return `Se ve en este video y está por publicar (todavía no está en el sitio público): ${[...new Set(funciones)].join("; ")}.\n`;
}

/**
 * Declaración de lo que ESE capítulo tapa en pantalla. Vacío si no tapa nada (no se afirma lo que no pasó).
 * @param {readonly string[]} oculta
 */
export function avisoOcultos(oculta) {
  if (!oculta.length) return "";
  return `En esta grabación se ocultaron algunos elementos de la pantalla para que cada video se centre en su tema; la app real los muestra: ${oculta.join("; ")}.\n`;
}

/**
 * @param {string} titulo
 * @param {readonly string[]} [oculta] lo que declara el capítulo en su campo `oculta`
 * @param {string} [aviso] franja superior del capítulo
 * @param {ReadonlyArray<{ titulo?: string }>} [escenas]
 */
export function textoDescripcion(titulo, oculta = [], aviso = AVISO_VOZ, escenas = []) {
  return (
    `${titulo}\n\n` +
    `${AVISO_EMERGENCIAS}\n` +
    avisoPorPublicar(escenas) +
    `${aviso}. La narración es voz sintética (edge-tts, ${VOZ.nombre}); no es una persona real.\n` +
    avisoOcultos(oculta) +
    `Sin música.\n`
  );
}
