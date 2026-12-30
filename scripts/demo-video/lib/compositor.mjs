// @ts-check
/**
 * Compositor ffmpeg. Por escena: fondo de marca + grabación en su zona (lib/disposicion.mjs), franja de
 * aviso de voz sintética, subtítulos ASS quemados y duración según lib/planificacion.mjs. Luego concatena
 * los segmentos, normaliza la voz a -16 LUFS en dos pasadas y hace UNA codificación final H.264 yuv420p
 * + AAC, 30 fps, faststart, con el bitrate topado para que el MP4 pese como máximo PESO.maxMiB.
 * La duración máxima y el peso máximo se COMPRUEBAN aquí y fallan si se pasan.
 */
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { codificarHastaQueQuepa, presupuestoBitrate } from "./bitrate.mjs";
import { filtroCamara } from "./camara.mjs";
import { AVISO_VOZ, FRANJA_AVISO, FUENTES_CANDIDATAS, LIENZO, LIMITE_SEGUNDOS, MARCA, NARRACION, PESO, PLAN, VOZ } from "./config.mjs";
import { textoDescripcion } from "./descripcion.mjs";
import { disposicion } from "./disposicion.mjs";
import { planificarEscenas, problemasDePlan } from "./planificacion.mjs";
import { duracionDe, ejecutar, FFMPEG_BASE } from "./proc.mjs";
import { aAss, aSrt, cubrirEscena, planificarBloques } from "./subtitulos.mjs";

/**
 * @typedef {object} EscenaLista
 * @property {import("./capitulo.mjs").Escena} escena
 * @property {import("./grabador.mjs").Grabacion} grabacion
 * @property {{ archivo: string, duracion: number, frases?: { inicio: number, fin: number }[] }} voz
 */

/**
 * Entrada de planificación de cada escena grabada.
 * @param {EscenaLista[]} escenas
 * @returns {import("./planificacion.mjs").EntradaPlan[]}
 */
export function entradasDePlan(escenas) {
  return escenas.map(({ escena, grabacion, voz }) => ({ tipo: escena.tipo, duracionVoz: voz.duracion, duracionGrabacion: grabacion.duracionUtil }));
}

/** @param {number} total */
export function comprobarLimite(total) {
  if (total > LIMITE_SEGUNDOS) {
    throw new Error(`El video dura ${total.toFixed(1)} s y el máximo es ${LIMITE_SEGUNDOS} s: córtalo por tema (divide el capítulo).`);
  }
}

/** @param {string} dir */
function prepararFuente(dir) {
  const origen = FUENTES_CANDIDATAS.find((f) => existsSync(f));
  if (!origen) throw new Error("No encontré una fuente en negrita; define DEMO_VIDEO_FUENTE con la ruta a un .ttf");
  copyFileSync(origen, join(dir, "fuente.ttf"));
}

/**
 * Filtro de una escena: grabación en su zona + franja de aviso + subtítulos.
 * Las diapositivas (estáticas) llevan un zoom lento 1,00 -> PLAN.zoomDiapositiva durante toda la escena.
 * @param {"movil" | "escritorio" | "diapositiva"} tipo
 * @param {{ duracion: number, factor: number }} plan
 * @param {number} duracionUtil
 * @param {{ camara?: boolean, focos?: import("./camara.mjs").Foco[] }} [opciones] acercamiento (solo móvil)
 */
export function filtroEscena(tipo, plan, duracionUtil, { camara = false, focos = [] } = {}) {
  const { fps, ancho, alto } = LIENZO;
  const d = disposicion(tipo, { camara });
  const relleno = Math.max(0, plan.duracion - duracionUtil * plan.factor) + 1;
  const marco = d.marco ? `drawbox=x=${d.marco.x}:y=${d.marco.y}:w=${d.marco.w}:h=${d.marco.h}:color=0x${MARCA.marco}:t=fill,` : "";
  const extender = `tpad=stop_mode=clone:stop_duration=${relleno.toFixed(3)},trim=duration=${plan.duracion.toFixed(3)},setpts=PTS-STARTPTS`;
  let tel;
  if (tipo === "diapositiva") {
    // Se amplía antes del zoompan: recortar sobre un cuadro mayor evita el temblor de redondeo de píxeles.
    const cuadros = Math.max(1, Math.round(plan.duracion * fps) - 1);
    tel =
      `[1:v]fps=${fps},scale=${ancho * 2}:${alto * 2}:flags=lanczos,${extender},` +
      `zoompan=z='1+${PLAN.zoomDiapositiva - 1}*on/${cuadros}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${ancho}x${alto}:fps=${fps}[tel]`;
  } else {
    // El recorte va ANTES de ralentizar: los focos están en tiempo de grabación.
    const acercar = camara ? `${filtroCamara(focos)},` : "";
    tel = `[1:v]${acercar}setpts=${plan.factor.toFixed(5)}*PTS,fps=${fps},scale=${d.tel.w}:${d.tel.h}:flags=lanczos,${extender}[tel]`;
  }
  const franja = `drawbox=x=0:y=0:w=iw:h=${FRANJA_AVISO.alto}:color=black@0.62:t=fill`;
  return [tel, `[0:v]${marco}format=yuv420p[fondo]`, `[fondo][tel]overlay=${d.tel.x}:${d.tel.y}:shortest=1,${franja},ass=escena.ass:fontsdir=.[v]`].join(";");
}

/**
 * @param {import("./capitulo.mjs").Capitulo} capitulo
 * @param {EscenaLista[]} escenas
 * @param {{ dirTrabajo: string, salida: string, permitirCongelado?: boolean }} destino salida = ruta SIN extensión
 * @returns {Promise<{ mp4: string, srt: string, descripcion: string, duracion: number, bytes: number }>}
 */
export async function componer(capitulo, escenas, { dirTrabajo, salida, permitirCongelado = false }) {
  const entradas = entradasDePlan(escenas);
  const planes = planificarEscenas(entradas);
  const problemas = problemasDePlan(capitulo.id, entradas, planes);
  if (problemas.length && !permitirCongelado) throw new Error(`Ritmo de escenas inválido:\n - ${problemas.map((p) => p.mensaje).join("\n - ")}`);
  for (const p of problemas) console.warn(`  AVISO (tolerado): ${p.mensaje}`);
  const total = planes.reduce((a, p) => a + p.duracion, 0);
  comprobarLimite(total);
  const tasa = presupuestoBitrate(total); // falla antes de gastar minutos si el video no puede caber
  mkdirSync(dirTrabajo, { recursive: true });
  prepararFuente(dirTrabajo);

  /** @type {{ inicio: number, fin: number, lineas: string[] }[]} */
  const bloquesGlobales = [];
  /** @type {string[]} */
  const segmentos = [];
  /** @type {string[]} */
  const audios = [];

  for (let i = 0; i < escenas.length; i++) {
    const { escena, grabacion, voz } = escenas[i];
    const plan = planes[i];
    // Los subtítulos llevan el texto ORIGINAL (la voz recibe las siglas ya normalizadas).
    const texto = escena.subtitulo ?? escena.narracion;
    const bloques = cubrirEscena(planificarBloques(texto, NARRACION.inicio, voz.duracion, voz.frases), plan.duracion);
    writeFileSync(join(dirTrabajo, "escena.ass"), aAss(bloques, plan.duracion, capitulo.aviso ?? AVISO_VOZ, { tipo: escena.tipo, camara: escena.camara, tema: escena.titulo ?? capitulo.titulo }), "utf8");
    for (const b of bloques) bloquesGlobales.push({ inicio: b.inicio + plan.inicio, fin: b.fin + plan.inicio, lineas: b.lineas });

    const seg = `seg-${i}.mp4`;
    await ejecutar(
      "ffmpeg",
      [
        ...FFMPEG_BASE,
        "-f", "lavfi", "-i", `color=c=0x${MARCA.fondo}:s=${LIENZO.ancho}x${LIENZO.alto}:r=${LIENZO.fps}`,
        "-ss", grabacion.recorteInicial.toFixed(3), "-i", grabacion.archivo,
        "-filter_complex", filtroEscena(escena.tipo, plan, grabacion.duracionUtil, { camara: escena.camara, focos: grabacion.focos }),
        // Segmento intermedio casi sin pérdida: la compresión que cuenta es la final (con tope de peso).
        "-map", "[v]", "-t", plan.duracion.toFixed(3), "-r", String(LIENZO.fps),
        "-c:v", "libx264", "-preset", "fast", "-crf", "12", "-pix_fmt", "yuv420p", "-g", String(LIENZO.fps), "-an", seg,
      ],
      { cwd: dirTrabajo },
    );
    segmentos.push(seg);

    const wav = `voz-${i}.wav`;
    const retraso = Math.round(NARRACION.inicio * 1000);
    await ejecutar(
      "ffmpeg",
      [...FFMPEG_BASE, "-i", voz.archivo, "-af", `adelay=${retraso}|${retraso},apad=whole_dur=${plan.duracion.toFixed(3)}`, "-t", plan.duracion.toFixed(3), "-ar", "48000", "-ac", "2", wav],
      { cwd: dirTrabajo },
    );
    audios.push(wav);
  }

  const lista = (/** @type {string[]} */ a) => a.map((f) => `file '${f}'`).join("\n");
  writeFileSync(join(dirTrabajo, "video.txt"), lista(segmentos));
  writeFileSync(join(dirTrabajo, "audio.txt"), lista(audios));
  await ejecutar("ffmpeg", [...FFMPEG_BASE, "-f", "concat", "-safe", "0", "-i", "video.txt", "-c", "copy", "video.mp4"], { cwd: dirTrabajo });
  await ejecutar("ffmpeg", [...FFMPEG_BASE, "-f", "concat", "-safe", "0", "-i", "audio.txt", "-c", "copy", "voz.wav"], { cwd: dirTrabajo });

  await normalizarVoz(dirTrabajo, "voz.wav", "voz-norm.wav");

  const mp4 = `${salida}.mp4`;
  const bytes = await codificarFinal(dirTrabajo, mp4, total, tasa.maxrateKbps);
  const duracion = await duracionDe(mp4);
  comprobarLimite(duracion);

  const srt = `${salida}.srt`;
  writeFileSync(srt, aSrt(bloquesGlobales), "utf8");
  const descripcion = `${salida}.descripcion.txt`;
  writeFileSync(descripcion, textoDescripcion(capitulo.titulo, capitulo.oculta, capitulo.aviso, capitulo.escenas), "utf8");
  return { mp4, srt, descripcion, duracion, bytes };
}

/**
 * Codificación final con tope de bitrate. Si el archivo se pasa de PESO.maxMiB (el tope es una cota
 * del codificador, no una garantía), repite con menos tasa; al agotar los intentos FALLA.
 * @param {string} cwd @param {string} mp4 @param {number} total @param {number} maxrateInicial kbit/s
 * @returns {Promise<number>} bytes del MP4 final
 */
async function codificarFinal(cwd, mp4, total, maxrateInicial) {
  const { bytes } = await codificarHastaQueQuepa(
    maxrateInicial,
    async (maxrate) => {
      await ejecutar(
        "ffmpeg",
        [
          ...FFMPEG_BASE, "-i", "video.mp4", "-i", "voz-norm.wav", "-map", "0:v", "-map", "1:a",
          "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", `${maxrate}k`, "-bufsize", `${maxrate * 2}k`,
          "-pix_fmt", "yuv420p", "-g", String(LIENZO.fps * 2),
          "-c:a", "aac", "-b:a", `${PESO.audioKbps}k`, "-ar", "48000", "-movflags", "+faststart", "-t", total.toFixed(3), mp4,
        ],
        { cwd },
      );
      return statSync(mp4).size;
    },
    { aviso: (b, maxrate) => console.warn(`  AVISO: ${(b / 1048576).toFixed(1)} MiB pasa de ${PESO.maxMiB} MiB con ${maxrate} kbit/s; reintento con menos tasa`) },
  );
  return bytes;
}

/**
 * loudnorm de dos pasadas (la segunda con los valores medidos y modo lineal).
 * @param {string} cwd @param {string} entrada @param {string} salida
 */
async function normalizarVoz(cwd, entrada, salida) {
  const objetivo = `I=${VOZ.lufs}:TP=${VOZ.picoVerdadero}:LRA=11`;
  const { stderr } = await ejecutar("ffmpeg", ["-hide_banner", "-nostats", "-i", entrada, "-af", `loudnorm=${objetivo}:print_format=json`, "-f", "null", "-"], { cwd });
  const json = stderr.slice(stderr.lastIndexOf("{"), stderr.lastIndexOf("}") + 1);
  const m = JSON.parse(json);
  const medido = `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`;
  await ejecutar("ffmpeg", [...FFMPEG_BASE, "-i", entrada, "-af", `loudnorm=${objetivo}:${medido}:linear=true,aresample=48000`, "-ar", "48000", "-ac", "2", salida], { cwd });
}
