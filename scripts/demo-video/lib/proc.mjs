// @ts-check
/** Ejecución de procesos externos (ffmpeg, ffprobe, edge-tts) sin shell, con errores legibles. */
import { execFile } from "node:child_process";

/**
 * @param {string} comando
 * @param {string[]} args
 * @param {{ cwd?: string, env?: NodeJS.ProcessEnv }} [opciones] sin env, hereda el del proceso
 * @returns {Promise<{ stdout: string, stderr: string }>}
 */
export function ejecutar(comando, args, opciones = {}) {
  return new Promise((ok, fallo) => {
    execFile(comando, args, { cwd: opciones.cwd, env: opciones.env, maxBuffer: 1 << 26, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        const cola = String(stderr || err.message).slice(-1500);
        fallo(new Error(`${comando} ${args.slice(0, 4).join(" ")} ... falló:\n${cola}`));
      } else ok({ stdout, stderr });
    });
  });
}

/** Opciones comunes de ffmpeg: silencioso y sobrescribe. */
export const FFMPEG_BASE = ["-hide_banner", "-loglevel", "error", "-y"];

/**
 * Duración en segundos de un archivo de audio o video.
 * @param {string} archivo
 * @returns {Promise<number>}
 */
export async function duracionDe(archivo) {
  const { stdout } = await ejecutar("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", archivo]);
  const d = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(d)) throw new Error(`ffprobe no devolvió duración para ${archivo}`);
  return d;
}

/**
 * Ancho y alto en píxeles del primer flujo de video de un archivo.
 * @param {string} archivo
 * @returns {Promise<{ ancho: number, alto: number }>}
 */
export async function dimensionesDe(archivo) {
  const { stdout } = await ejecutar("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", archivo]);
  const [ancho, alto] = stdout.trim().split("x").map(Number);
  if (!Number.isFinite(ancho) || !Number.isFinite(alto)) throw new Error(`ffprobe no devolvió dimensiones para ${archivo}`);
  return { ancho, alto };
}
