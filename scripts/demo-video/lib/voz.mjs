// @ts-check
/** Generador de voz: edge-tts (es-CO-GonzaloNeural) con caché por hash del texto y duración con ffprobe. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CACHE_VOZ, VOZ } from "./config.mjs";
import { duracionDe, ejecutar } from "./proc.mjs";
import { normalizarParaVoz } from "./siglas.mjs";
import { parsearSrt } from "./subtitulos.mjs";

/**
 * Caracteres por segundo máximos plausibles de la voz (medido: 13 a 16,5 c/s con es-CO-GonzaloNeural).
 * Si el audio es más "rápido" que esto, edge-tts devolvió un mp3 truncado (pasó: 414 caracteres en
 * 4,7 s) y la narración quedaría cortada con la pantalla en silencio.
 */
const MAX_CARACTERES_POR_SEGUNDO = 22;
const INTENTOS = 4;

/**
 * ¿Dura el audio lo suficiente para el texto? Pura, para poder probarla.
 * @param {string} texto @param {number} duracion
 */
export function audioCompleto(texto, duracion) {
  return duracion > 0 && texto.length / duracion <= MAX_CARACTERES_POR_SEGUNDO;
}

/**
 * Sintetiza `texto` a mp3 (reutiliza la caché si el texto y la voz no cambiaron).
 * - Las siglas se normalizan ANTES de sintetizar (la caché se indexa por lo que se pronuncia).
 * - edge-tts escribe además un SRT con el tiempo real de cada oración (`.srt` junto al mp3): los
 *   subtítulos lo usan para seguir la voz. Una entrada de caché sin su .srt se vuelve a sintetizar.
 * - El texto viaja por archivo UTF-8 (no por argv) para no depender de la codificación de la consola.
 * - Escribe a temporales y solo promueve a caché si el audio está completo; si no, reintenta y, al
 *   agotar los intentos, FALLA (nunca se compone un video con la narración cortada).
 * @param {string} texto texto ORIGINAL de la narración
 * @returns {Promise<{ archivo: string, duracion: number, frases: { inicio: number, fin: number }[] }>}
 */
export async function sintetizar(texto) {
  mkdirSync(CACHE_VOZ, { recursive: true });
  const hablado = normalizarParaVoz(texto);
  const hash = createHash("sha1").update(`${VOZ.nombre}\n${hablado}`).digest("hex").slice(0, 16);
  const mp3 = join(CACHE_VOZ, `${hash}.mp3`);
  const srt = join(CACHE_VOZ, `${hash}.srt`);
  if (existsSync(mp3) && existsSync(srt)) {
    const cacheada = await duracionDe(mp3);
    if (audioCompleto(hablado, cacheada)) return { archivo: mp3, duracion: cacheada, frases: parsearSrt(readFileSync(srt, "utf8")) };
    rmSync(mp3); // caché envenenada por una síntesis truncada de una versión anterior
  }
  const txt = join(CACHE_VOZ, `${hash}.txt`);
  writeFileSync(txt, hablado, "utf8");
  const temporal = join(CACHE_VOZ, `${hash}.parcial.mp3`);
  const temporalSrt = join(CACHE_VOZ, `${hash}.parcial.srt`);
  for (let intento = 1; intento <= INTENTOS; intento++) {
    await ejecutar("python", ["-m", "edge_tts", "--voice", VOZ.nombre, "--file", txt, "--write-media", temporal, "--write-subtitles", temporalSrt]);
    const duracion = await duracionDe(temporal);
    if (audioCompleto(hablado, duracion)) {
      renameSync(temporal, mp3);
      renameSync(temporalSrt, srt);
      return { archivo: mp3, duracion, frases: parsearSrt(readFileSync(srt, "utf8")) };
    }
  }
  rmSync(temporal, { force: true });
  rmSync(temporalSrt, { force: true });
  throw new Error(`edge-tts devolvió audio truncado ${INTENTOS} veces para: "${texto.slice(0, 60)}..."`);
}
