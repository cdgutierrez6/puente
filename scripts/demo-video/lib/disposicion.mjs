// @ts-check
/**
 * Geometría de cada tipo de escena dentro del lienzo de 1920x1080. PURA: el compositor dibuja con ella
 * y los subtítulos (ASS) se colocan con ella, de modo que nada se superpone por construcción
 * (un test lo comprueba: rótulo, teléfono y panel de texto ocupan zonas disjuntas).
 *
 * Móvil: franja de aviso arriba; a la izquierda un panel con el título del tema y el subtítulo grande;
 * a la derecha el teléfono lo más grande posible. Escritorio: página centrada, subtítulo debajo.
 * Diapositiva: todo el lienzo (el rótulo se pinta sobre su margen superior, que no lleva contenido).
 */
import { CAMARA, ESCRITORIO_EN_LIENZO, FRANJA_AVISO, LIENZO, MOVIL, PANEL_CAMARA, PANEL_MOVIL } from "./config.mjs";

/** @typedef {{ x: number, y: number, w: number, h: number }} Rect */

/**
 * @typedef {object} Disposicion
 * @property {Rect} tel dónde va la grabación
 * @property {Rect | null} marco recuadro de color tras la grabación (null en diapositivas)
 * @property {Rect} franjaAviso franja del rótulo de voz sintética
 * @property {Rect | null} panel zona de texto a la izquierda del teléfono (solo móvil)
 */

const par = (/** @type {number} */ n) => n - (n % 2);
const MARCO = 8;

/**
 * @param {"movil" | "escritorio" | "diapositiva"} tipo
 * @param {{ camara?: boolean }} [opciones] camara = escena móvil con acercamiento (ver CAMARA)
 * @returns {Disposicion}
 */
export function disposicion(tipo, { camara = false } = {}) {
  const franjaAviso = { x: 0, y: 0, w: LIENZO.ancho, h: FRANJA_AVISO.alto };
  if (tipo === "diapositiva") {
    return { tel: { x: 0, y: 0, w: LIENZO.ancho, h: LIENZO.alto }, marco: null, franjaAviso, panel: null };
  }
  if (tipo === "escritorio") {
    const { ancho: w, alto: h, margenSuperior: y } = ESCRITORIO_EN_LIENZO;
    const tel = { x: Math.round((LIENZO.ancho - w) / 2), y, w, h };
    return { tel, marco: expandir(tel), franjaAviso, panel: null };
  }
  if (camara && tipo === "movil") {
    const { ancho: w, alto: h, margenDerecho, margenSuperior: y } = CAMARA.zona;
    const tel = { x: LIENZO.ancho - margenDerecho - w, y, w, h };
    return { tel, marco: expandir(tel), franjaAviso, panel: panelIzquierdo(tel, PANEL_CAMARA) };
  }
  const h = MOVIL.altoEnLienzo;
  const w = par(Math.round((MOVIL.ancho / MOVIL.alto) * h));
  const tel = { x: LIENZO.ancho - MOVIL.margenDerecho - w, y: FRANJA_AVISO.alto + MARCO + 2, w, h };
  const panel = panelIzquierdo(tel, PANEL_MOVIL);
  return { tel, marco: expandir(tel), franjaAviso, panel };
}

/** @param {Rect} tel @param {{ margenIzquierdo: number, separacionConTelefono: number }} p @returns {Rect} */
function panelIzquierdo(tel, p) {
  return { x: p.margenIzquierdo, y: FRANJA_AVISO.alto, w: tel.x - p.separacionConTelefono - p.margenIzquierdo, h: LIENZO.alto - FRANJA_AVISO.alto };
}

/** @param {Rect} r @returns {Rect} */
function expandir(r) {
  return { x: r.x - MARCO, y: r.y - MARCO, w: r.w + 2 * MARCO, h: r.h + 2 * MARCO };
}

/** @param {Rect} a @param {Rect} b */
export function seSolapan(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
