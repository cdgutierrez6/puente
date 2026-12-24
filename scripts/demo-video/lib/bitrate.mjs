// @ts-check
/** Presupuesto de bitrate para que un MP4 no pase de un tamaño máximo. PURO. */
import { PESO } from "./config.mjs";

const MIB = 1024 * 1024;

/**
 * Tasa de video (kbit/s) tal que audio + video + contenedor cabe en `maxMiB` para esa duración.
 * El margen cubre el contenedor y el sobrepaso del buffer del codificador. Se usa como `-maxrate`:
 * en pantallas casi estáticas x264 gasta mucho menos y el techo no se nota; en las que se mueven, manda.
 * @param {number} duracionS
 * @param {{ maxMiB?: number, audioKbps?: number, techoVideoKbps?: number, margen?: number }} [o]
 * @returns {{ maxrateKbps: number, bufsizeKbps: number }}
 */
export function presupuestoBitrate(duracionS, o = {}) {
  const { maxMiB = PESO.maxMiB, audioKbps = PESO.audioKbps, techoVideoKbps = PESO.techoVideoKbps, margen = PESO.margen } = o;
  if (!(duracionS > 0)) throw new Error("duración inválida para calcular el bitrate");
  const totalKbps = (maxMiB * MIB * 8 * margen) / duracionS / 1000;
  const video = Math.floor(Math.min(techoVideoKbps, totalKbps - audioKbps));
  if (video < 300) {
    throw new Error(`Un video de ${duracionS.toFixed(0)} s no cabe en ${maxMiB} MiB con texto legible (quedarían ${video} kbit/s): córtalo por tema.`);
  }
  return { maxrateKbps: video, bufsizeKbps: video * 2 };
}

/** @param {number} bytes @param {number} [maxMiB] */
export const excedePeso = (bytes, maxMiB = PESO.maxMiB) => bytes > maxMiB * MIB;

/**
 * Política de reintento de la codificación final. PURA respecto al disco: recibe `codificar(maxrateKbps)`
 * (que devuelve los bytes del MP4 resultante) y la repite con menos tasa mientras pase de PESO.maxMiB.
 * Al agotar los intentos FALLA: un MP4 de más de 28 MiB no cabe en el envío y no debe darse por bueno.
 * @param {number} maxrateInicial kbit/s
 * @param {(maxrateKbps: number) => Promise<number>} codificar
 * @param {{ reintentos?: number, reduccion?: number, maxMiB?: number, aviso?: (bytes: number, maxrate: number) => void }} [o]
 * @returns {Promise<{ bytes: number, maxrateKbps: number, intentos: number }>}
 */
export async function codificarHastaQueQuepa(maxrateInicial, codificar, { reintentos = PESO.reintentos, reduccion = PESO.reduccionPorReintento, maxMiB = PESO.maxMiB, aviso } = {}) {
  let maxrate = maxrateInicial;
  for (let intento = 1; intento <= reintentos; intento++) {
    const bytes = await codificar(maxrate);
    if (!excedePeso(bytes, maxMiB)) return { bytes, maxrateKbps: maxrate, intentos: intento };
    aviso?.(bytes, maxrate);
    maxrate = Math.floor(maxrate * reduccion);
  }
  throw new Error(`El MP4 pesa más de ${maxMiB} MiB tras ${reintentos} intentos: divide el capítulo.`);
}
