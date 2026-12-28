// @ts-check
/**
 * Subtítulos: segmentar el texto en CLÁUSULAS, repartir el tiempo siguiendo la voz y serializar a
 * SRT (entregable) y ASS (quemado). Funciones puras, sin E/S.
 *
 * Invariantes (con test): un bloque son a lo sumo SUBTITULOS.maxLineas líneas de SUBTITULOS.maxCaracteresLinea;
 * una cláusula (lo que hay entre comas/puntos) no se corta salvo que ella sola no quepa en un bloque; los
 * bloques de una escena son contiguos (sin huecos) y terminan cuando termina la narración.
 */
import { FRANJA_AVISO, LIENZO, MARCA, PANEL_CAMARA, PANEL_MOVIL, SUBTITULOS } from "./config.mjs";
import { disposicion } from "./disposicion.mjs";

export const MAX_CARACTERES_LINEA = SUBTITULOS.maxCaracteresLinea;

/**
 * Parte `texto` en 1 o 2 líneas de a lo sumo `max` caracteres, lo más parejas posible y prefiriendo
 * cortar tras una coma. Devuelve null si no cabe en dos líneas.
 * @param {string} texto @param {number} [max]
 * @returns {string[] | null}
 */
export function partirEnLineas(texto, max = MAX_CARACTERES_LINEA) {
  if (texto.length <= max) return [texto];
  /** @type {string[] | null} */
  let mejor = null;
  let mejorPuntaje = Infinity;
  for (let i = texto.indexOf(" "); i !== -1; i = texto.indexOf(" ", i + 1)) {
    const a = texto.slice(0, i);
    const b = texto.slice(i + 1);
    if (a.length > max || b.length > max) continue;
    const puntaje = Math.abs(a.length - b.length) - (/[,;:]$/.test(a) ? 8 : 0);
    if (puntaje < mejorPuntaje) {
      mejorPuntaje = puntaje;
      mejor = [a, b];
    }
  }
  return mejor;
}

const cabe = (/** @type {string} */ t) => partirEnLineas(t) !== null;

/** Palabras ante las que conviene cortar (el corte cae ANTES de ellas, nunca dejándolas colgadas al final). */
const CONECTORES = new Set(["y", "o", "e", "u", "que", "pero", "porque", "para", "con", "sin", "cuando", "donde", "si", "ni", "como", "por"]);

/**
 * Último recurso: una cláusula que sola no cabe en un bloque se parte entre palabras en piezas PAREJAS
 * (nunca una palabra huérfana al final), cortando de preferencia antes de un conector.
 * @param {string} texto
 */
function partirPorPalabras(texto) {
  const palabras = texto.split(" ");
  for (let piezas = Math.ceil(texto.length / (2 * MAX_CARACTERES_LINEA - 4)); piezas <= palabras.length; piezas++) {
    // Posición (índice de palabra) donde empieza cada pieza tras la primera.
    const inicios = [0];
    for (let k = 1; k < piezas; k++) {
      const ideal = (texto.length * k) / piezas;
      let acumulado = 0;
      let mejor = -1;
      let mejorPuntaje = Infinity;
      palabras.forEach((palabra, i) => {
        if (i > inicios[inicios.length - 1] && Math.abs(acumulado - ideal) <= 9) {
          const puntaje = Math.abs(acumulado - ideal) - (CONECTORES.has(palabra.toLowerCase()) ? 8 : 0);
          if (puntaje < mejorPuntaje) {
            mejorPuntaje = puntaje;
            mejor = i;
          }
        }
        acumulado += palabra.length + 1;
      });
      if (mejor < 0) break;
      inicios.push(mejor);
    }
    const resultado = inicios.map((ini, k) => palabras.slice(ini, inicios[k + 1] ?? palabras.length).join(" "));
    if (inicios.length === piezas && resultado.every(cabe)) return resultado;
  }
  return [texto];
}

/**
 * Textos de los bloques de UNA oración: si cabe, uno; si no, cláusulas (cortes en , ; :) empaquetadas
 * mientras quepan.
 * @param {string} oracion
 * @returns {string[]}
 */
function bloquesDeOracion(oracion) {
  if (cabe(oracion)) return [oracion];
  /** @type {string[]} */
  const bloques = [];
  let actual = "";
  for (const clausula of oracion.split(/(?<=[,;:])\s+/)) {
    const candidata = actual ? `${actual} ${clausula}` : clausula;
    if (cabe(candidata)) actual = candidata;
    else {
      if (actual) bloques.push(actual);
      actual = clausula;
    }
  }
  if (actual) bloques.push(actual);
  return bloques.flatMap((b) => (cabe(b) ? [b] : partirPorPalabras(b)));
}

/**
 * Oraciones de un texto. Corta tras . ! ? seguidos de espacio, así que "3.0" o "AGPL-3.0" no se parten.
 * @param {string} texto
 */
export function dividirOraciones(texto) {
  return texto.replace(/\s+/g, " ").trim().split(/(?<=[.!?…])\s+/).filter(Boolean);
}

/**
 * Bloques agrupados por oración (la voz marca los límites por oración).
 * @param {string} texto
 * @returns {string[][][]} oración -> bloques -> líneas
 */
export function bloquesPorOracion(texto) {
  return dividirOraciones(texto).map((o) =>
    bloquesDeOracion(o).map((b) => {
      const lineas = partirEnLineas(b);
      // Una palabra más larga que la línea (URL, ruta) no se puede partir: es un error de autoría, no un desborde silencioso.
      if (!lineas) throw new Error(`Subtítulo imposible de ajustar a ${SUBTITULOS.maxLineas} líneas de ${MAX_CARACTERES_LINEA} caracteres (¿palabra o URL demasiado larga?): "${b}"`);
      return lineas;
    }),
  );
}

/**
 * @param {string} texto
 * @returns {string[][]} lista plana de bloques; cada bloque es una lista de 1-2 líneas
 */
export function dividirEnBloques(texto) {
  return bloquesPorOracion(texto).flat();
}

/**
 * Reparte [desde, hasta] entre bloques en proporción a sus caracteres; contiguos y sin huecos.
 * @param {string[][]} bloques @param {number} desde @param {number} hasta
 */
function repartir(bloques, desde, hasta) {
  const pesos = bloques.map((b) => b.join(" ").length);
  const total = pesos.reduce((a, b) => a + b, 0) || 1;
  let cursor = desde;
  return bloques.map((lineas, i) => {
    const fin = i === bloques.length - 1 ? hasta : cursor + (pesos[i] / total) * (hasta - desde);
    const bloque = { inicio: cursor, fin, lineas };
    cursor = fin;
    return bloque;
  });
}

/**
 * Tiempos de los bloques siguiendo la voz.
 * Con `frases` (inicio de cada oración según edge-tts, en segundos desde el comienzo del audio) cada
 * oración arranca cuando la voz la empieza y sus bloques se reparten por caracteres dentro de ella.
 * Sin `frases` (o si su cantidad no coincide con las oraciones del texto) se reparte por caracteres
 * todo el audio. En ambos casos los bloques son contiguos y el último termina al acabar la narración.
 * @param {string} texto
 * @param {number} inicio segundo (relativo a la escena) en que arranca la narración
 * @param {number} duracion duración medida de la narración (ffprobe)
 * @param {{ inicio: number }[]} [frases]
 * @returns {{ inicio: number, fin: number, lineas: string[] }[]}
 */
export function planificarBloques(texto, inicio, duracion, frases = []) {
  const oraciones = bloquesPorOracion(texto);
  const fin = inicio + duracion;
  if (!frases.length || frases.length !== oraciones.length) return repartir(oraciones.flat(), inicio, fin);
  let previo = inicio;
  const arranques = frases.map((f) => (previo = Math.min(fin, Math.max(previo, inicio + f.inicio))));
  return oraciones.flatMap((bloques, k) => repartir(bloques, arranques[k], k + 1 < arranques.length ? arranques[k + 1] : fin));
}

/**
 * Ningún momento sin subtítulo: el primer bloque sale desde el primer fotograma y el último se queda
 * hasta que termina la escena (la grabación puede durar más que la voz).
 * @param {{ inicio: number, fin: number, lineas: string[] }[]} bloques @param {number} duracionEscena
 */
export function cubrirEscena(bloques, duracionEscena) {
  return bloques.map((b, i) => ({ ...b, inicio: i === 0 ? 0 : b.inicio, fin: i === bloques.length - 1 ? Math.max(b.fin, duracionEscena) : b.fin }));
}

/**
 * Lee el SRT que emite edge-tts (`--write-subtitles`, una entrada por oración con su tiempo real de voz).
 * Sus inicios alimentan a planificarBloques.
 * @param {string} srt
 * @returns {{ inicio: number, fin: number }[]}
 */
export function parsearSrt(srt) {
  const tiempo = (/** @type {string} */ h, /** @type {string} */ m, /** @type {string} */ s, /** @type {string} */ ms) => +h * 3600 + +m * 60 + +s + +ms / 1000;
  const re = /(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/g;
  return [...srt.matchAll(re)].map((m) => ({ inicio: tiempo(m[1], m[2], m[3], m[4]), fin: tiempo(m[5], m[6], m[7], m[8]) }));
}

/** @param {number} s @param {string} sep */
function hms(s, sep) {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const seg = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (/** @type {number} */ n, /** @type {number} */ w = 2) => String(n).padStart(w, "0");
  return `${p(h)}:${p(m)}:${p(seg)}${sep}${p(r, 3)}`;
}

/**
 * @param {{ inicio: number, fin: number, lineas: string[] }[]} bloques tiempos absolutos del video
 * @returns {string} contenido de un .srt
 */
export function aSrt(bloques) {
  return bloques.map((b, i) => `${i + 1}\n${hms(b.inicio, ",")} --> ${hms(b.fin, ",")}\n${b.lineas.join("\n")}\n`).join("\n");
}

/** @param {number} s tiempo ASS H:MM:SS.cc */
function tiempoAss(s) {
  const cs = Math.max(0, Math.round(s * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const seg = Math.floor((cs % 6000) / 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(seg).padStart(2, "0")}.${String(cs % 100).padStart(2, "0")}`;
}

/** Texto seguro para ASS: sin llaves (override tags) ni saltos reales. */
const limpiarAss = (/** @type {string} */ t) => t.replace(/[{}]/g, "");

/** Color RRGGBB (hex web) a ASS (&HAABBGGRR). */
const colorAss = (/** @type {string} */ rrggbb) => `&H00${rrggbb.slice(4, 6)}${rrggbb.slice(2, 4)}${rrggbb.slice(0, 2)}`.toUpperCase();

/**
 * Corte de palabras voraz para títulos (varias líneas, ninguna pasa de `max` salvo una palabra suelta).
 * @param {string} texto @param {number} max
 * @returns {string[]}
 */
export function envolver(texto, max) {
  /** @type {string[]} */
  const lineas = [];
  let actual = "";
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const candidata = actual ? `${actual} ${palabra}` : palabra;
    if (actual && candidata.length > max) {
      lineas.push(actual);
      actual = palabra;
    } else actual = candidata;
  }
  if (actual) lineas.push(actual);
  return lineas;
}

/**
 * ASS de una escena (tiempos relativos al inicio de la escena).
 * El rótulo de voz sintética va en SU franja superior (disposicion.franjaAviso), siempre visible y sin
 * tapar nada. En móvil, título y subtítulo van en el panel izquierdo, fuera del teléfono.
 * @param {{ inicio: number, fin: number, lineas: string[] }[]} bloques
 * @param {number} duracionEscena
 * @param {string} aviso texto fijo de la franja superior
 * @param {{ tipo?: "movil" | "escritorio" | "diapositiva", tema?: string, camara?: boolean }} [opciones] tema = título del panel (móvil)
 * @returns {string}
 */
export function aAss(bloques, duracionEscena, aviso, { tipo = "escritorio", tema = "", camara = false } = {}) {
  const { panel } = disposicion(tipo, { camara });
  const medidas = camara ? PANEL_CAMARA : PANEL_MOVIL;
  const movil = tipo === "movil" && panel !== null;
  const margenDerechoPanel = panel ? LIENZO.ancho - (panel.x + panel.w) : 0;
  const estilos = [
    "Style: Sub,Arial,56,&H00FFFFFF,&H00FFFFFF,&H33101010,&H00000000,-1,0,0,0,100,100,0,0,3,10,0,2,120,120,28,1",
    `Style: Aviso,Arial,${FRANJA_AVISO.tamanoFuente},&H00F2F2F2,&H00F2F2F2,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,8,24,24,${Math.round((FRANJA_AVISO.alto - FRANJA_AVISO.tamanoFuente) / 2) - 2},1`,
  ];
  if (panel) {
    estilos.push(
      `Style: SubMovil,Arial,${medidas.tamanoSubtitulo},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,1,${panel.x},${margenDerechoPanel},190,1`,
      `Style: Tema,Arial,${medidas.tamanoTitulo},${colorAss(MARCA.acento)},${colorAss(MARCA.acento)},&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,7,${panel.x},${margenDerechoPanel},150,1`,
    );
  }
  const cabecera = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${LIENZO.ancho}`,
    `PlayResY: ${LIENZO.alto}`,
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    ...estilos,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  const eventos = [`Dialogue: 2,${tiempoAss(0)},${tiempoAss(duracionEscena)},Aviso,,0,0,0,,${limpiarAss(aviso)}`];
  if (movil && tema) {
    const titulo = envolver(tema, medidas.maxCaracteresTitulo).map(limpiarAss).join("\\N");
    eventos.push(`Dialogue: 0,${tiempoAss(0)},${tiempoAss(duracionEscena)},Tema,,0,0,0,,${titulo}`);
  }
  const estilo = movil ? "SubMovil" : "Sub";
  // El panel del acercamiento es angosto: el mismo bloque (mismos tiempos que el .srt) se re-parte en líneas cortas.
  const lineasEnPantalla = (/** @type {string[]} */ l) => (movil && camara ? envolver(l.join(" "), PANEL_CAMARA.maxCaracteresSubtitulo) : l);
  for (const b of bloques) {
    eventos.push(`Dialogue: 1,${tiempoAss(b.inicio)},${tiempoAss(b.fin)},${estilo},,0,0,0,,${lineasEnPantalla(b.lineas).map(limpiarAss).join("\\N")}`);
  }
  return [...cabecera, ...eventos, ""].join("\n");
}
