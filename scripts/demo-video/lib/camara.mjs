// @ts-check
/**
 * Acercamiento de las escenas móviles: la grabación es la pantalla completa del teléfono y aquí se decide
 * qué franja se ve en cada instante, siguiendo lo que el guion enfoca. El recorte lo hace ffmpeg sobre el
 * video ya grabado, así que la app no se altera. Salvo el registro de focos, todo es PURO (con test).
 */
import { CAMARA, CAPTURA, MOVIL } from "./config.mjs";

/** @typedef {{ t: number, y: number, alto: number }} Foco t en segundos; y/alto en píxeles CSS del viewport */

/** @type {WeakMap<object, { en: number, y: number, alto: number }[]>} */
const registro = new WeakMap();

/** @param {object} pagina @param {number} en Date.now() al empezar a enfocar @param {{ y: number, height: number }} caja */
export function registrarFoco(pagina, en, caja) {
  const lista = registro.get(pagina) ?? [];
  lista.push({ en, y: caja.y, alto: caja.height });
  registro.set(pagina, lista);
}

/** @param {object} pagina */
export const focosDe = (pagina) => registro.get(pagina) ?? [];

/** @param {{ camara?: boolean }} escena */
export const escalaDeCaptura = (escena) => (escena.camara ? CAMARA.escala : CAPTURA.escala);

const par = (/** @type {number} */ n) => Math.round(n / 2) * 2;

/** Franja (en píxeles del video grabado) que llena la zona del lienzo sin deformar. */
export function recorteDeCamara() {
  const w = par(CAMARA.anchoCss * CAMARA.escala);
  return {
    w,
    h: par((w * CAMARA.zona.alto) / CAMARA.zona.ancho),
    x: par(((MOVIL.ancho - CAMARA.anchoCss) / 2) * CAMARA.escala),
    altoVideo: MOVIL.alto * CAMARA.escala,
  };
}

/** Aire sobre un elemento más alto que la franja: se muestra desde su comienzo. */
const MARGEN_SUPERIOR_CSS = 14;

/**
 * Posición vertical del recorte (px de video) para un foco: centrado, o alineado arriba si no cabe.
 * @param {{ y: number, alto: number }} foco
 */
export function alturaDeCamara(foco) {
  const { h, altoVideo } = recorteDeCamara();
  const altoCss = h / CAMARA.escala;
  const arriba = foco.alto > altoCss - 2 * MARGEN_SUPERIOR_CSS ? foco.y - MARGEN_SUPERIOR_CSS : foco.y + foco.alto / 2 - altoCss / 2;
  return Math.round(Math.min(altoVideo - h, Math.max(0, arriba * CAMARA.escala)));
}

/**
 * Expresión ffmpeg de `y` en función de `t`: parte del primer foco y pasa al siguiente con arranque y
 * frenado suaves. Es una suma de escalones: sin `if` anidados.
 * @param {Foco[]} focos en orden
 */
export function expresionPaneo(focos) {
  if (!focos.length) return "0";
  const partes = [String(alturaDeCamara(focos[0]))];
  for (let i = 1; i < focos.length; i++) {
    const salto = alturaDeCamara(focos[i]) - alturaDeCamara(focos[i - 1]);
    if (!salto) continue;
    const p = `clip((t-${Math.max(0, focos[i].t).toFixed(3)})/${CAMARA.transicionS},0,1)`;
    partes.push(`(${salto})*${p}*${p}*(3-2*${p})`);
  }
  return partes.join("+");
}

/** Filtro `crop` de una escena con acercamiento. @param {Foco[]} focos */
export function filtroCamara(focos) {
  const { w, h, x } = recorteDeCamara();
  return `crop=w=${w}:h=${h}:x=${x}:y='${expresionPaneo(focos)}'`;
}
