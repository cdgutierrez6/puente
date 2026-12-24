// @ts-check
/**
 * Planificación de escenas: cuánto dura cada una, a qué velocidad se reproduce su grabación y qué
 * problemas de ritmo tiene. PURA (sin disco ni ffmpeg) para poder probarla a fondo.
 *
 * Regla de duración: max(narración + colchones, grabación), alineada al fotograma. Solo se ralentiza
 * (máx. MAX_RALENTIZACION) y, si aun así sobra tiempo, se CONGELA el último fotograma. Una pantalla de
 * app congelada es una escena muerta: más de PLAN.maxCongeladoAppS es un error de autoría, no de ffmpeg.
 */
import { LIENZO, MAX_RALENTIZACION, NARRACION, PLAN } from "./config.mjs";

/** Redondea hacia arriba al fotograma, para que audio y video midan lo mismo. */
export const alFotograma = (/** @type {number} */ s) => Math.ceil(s * LIENZO.fps) / LIENZO.fps;

/**
 * @typedef {object} EntradaPlan
 * @property {"movil" | "escritorio" | "diapositiva"} tipo
 * @property {number} duracionVoz segundos de narración
 * @property {number} [duracionGrabacion] segundos de grabación útil (ausente = aún no grabada)
 */

/**
 * @typedef {object} Plan
 * @property {number} duracion
 * @property {number} inicio segundo en que arranca la escena dentro del video
 * @property {number} factor ralentización aplicada a la grabación (1 = tal cual)
 * @property {number} congelado segundos finales con la imagen congelada (0 en diapositivas: se mueven con zoom)
 */

/**
 * @param {EntradaPlan[]} escenas
 * @returns {Plan[]}
 */
export function planificarEscenas(escenas) {
  let inicio = 0;
  return escenas.map(({ tipo, duracionVoz, duracionGrabacion = 0 }) => {
    const narrada = duracionVoz + NARRACION.inicio + NARRACION.cola;
    const duracion = alFotograma(Math.max(narrada, duracionGrabacion));
    const esApp = tipo !== "diapositiva";
    const factor = esApp && duracionGrabacion > 0 ? Math.max(1, Math.min(MAX_RALENTIZACION, duracion / duracionGrabacion)) : 1;
    const congelado = esApp && duracionGrabacion > 0 ? Math.max(0, duracion - duracionGrabacion * factor) : 0;
    const plan = { duracion, inicio, factor, congelado };
    inicio += duracion;
    return plan;
  });
}

/**
 * @typedef {object} ProblemaDePlan
 * @property {"diapositiva" | "congelado"} tipo clasifica el problema (los llamadores filtran por tipo, no por texto)
 * @property {string} mensaje redactado para el autor del capítulo
 */

/**
 * Problemas de ritmo del plan, redactados para el autor del capítulo (nombran capítulo y escena).
 * @param {string} idCapitulo
 * @param {EntradaPlan[]} escenas
 * @param {Plan[]} planes
 * @returns {ProblemaDePlan[]}
 */
export function problemasDePlan(idCapitulo, escenas, planes) {
  /** @type {ProblemaDePlan[]} */
  const problemas = [];
  escenas.forEach((e, i) => {
    const p = planes[i];
    const donde = `capítulo "${idCapitulo}", escena ${i + 1} (${e.tipo})`;
    if (e.tipo === "diapositiva") {
      if (p.duracion > PLAN.maxDiapositivaS) {
        problemas.push({ tipo: "diapositiva", mensaje: `${donde}: diapositiva estática de ${p.duracion.toFixed(1)} s (máximo ${PLAN.maxDiapositivaS} s). Parte la narración en dos escenas.` });
      }
    } else if (e.duracionGrabacion !== undefined && p.congelado > PLAN.maxCongeladoAppS) {
      problemas.push({
        tipo: "congelado",
        mensaje:
          `${donde}: pantalla de app congelada ${p.congelado.toFixed(1)} s (máximo ${PLAN.maxCongeladoAppS} s): ` +
          `la narración dura ${e.duracionVoz.toFixed(1)} s y la grabación ${e.duracionGrabacion.toFixed(1)} s. ` +
          `Alarga la acción de la escena (más scroll o pasos) o parte la narración.`,
      });
    }
  });
  return problemas;
}
