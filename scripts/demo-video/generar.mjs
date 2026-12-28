// @ts-check
/**
 * Orquestador. Uso:
 *   node scripts/demo-video/generar.mjs <id-capitulo|todos> [--base=https://...] [--conservar]
 * Lee capitulos/<id>.mjs y produce test-results/demo-video/<id>.mp4 + .srt (+ .descripcion.txt).
 * Falla (código 1) si un video pasa de 180 s, pesa más de 28 MiB o tiene una pantalla de app congelada > 2,5 s.
 */
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { BASE_URL_POR_DEFECTO, LIMITE_SEGUNDOS, NARRACION, PESO, SALIDA, TMP } from "./lib/config.mjs";
import { planificarEscenas, problemasDePlan } from "./lib/planificacion.mjs";
import { escalaDeCaptura } from "./lib/camara.mjs";
import { validarCapitulo } from "./lib/capitulo.mjs";
import { componer, comprobarLimite } from "./lib/compositor.mjs";
import { grabarEscena } from "./lib/grabador.mjs";
import { lanzarNavegador } from "./lib/navegador.mjs";
import { sintetizar } from "./lib/voz.mjs";

const DIR_CAPITULOS = join(dirname(fileURLToPath(import.meta.url)), "capitulos");

/** @param {string} id */
async function cargarCapitulo(id) {
  const modulo = await import(pathToFileURL(join(DIR_CAPITULOS, `${id}.mjs`)).href);
  return validarCapitulo(modulo.default);
}

/** @returns {Promise<string[]>} ids de capítulos reales (sin los de prueba, que se piden por nombre) */
async function listarCapitulos() {
  const archivos = readdirSync(DIR_CAPITULOS).filter((f) => f.endsWith(".mjs") && !f.startsWith("_"));
  const ids = [];
  for (const f of archivos) {
    const c = await cargarCapitulo(f.replace(/\.mjs$/, ""));
    if (!c.soloPrueba) ids.push(c.id);
  }
  return ids.sort();
}

/** Silencio (grabación más larga que la voz) a partir del cual se avisa. El caso contrario (imagen congelada) es un ERROR en el compositor. */
const SILENCIO_AVISO_S = 2.5;

/**
 * @param {number} numero @param {number} voz @param {number} grabacion
 */
function avisarSilencio(numero, voz, grabacion) {
  if (grabacion - voz > SILENCIO_AVISO_S) {
    console.warn(`  AVISO escena ${numero}: voz ${voz.toFixed(1)} s, grabación ${grabacion.toFixed(1)} s (pantalla muda de ${(grabacion - voz).toFixed(1)} s)`);
  }
}

/**
 * @param {string} id @param {string} base @param {boolean} conservar
 */
async function generarUno(id, base, conservar, permitirCongelado) {
  const capitulo = await cargarCapitulo(id);
  console.log(`\n== ${capitulo.id}: ${capitulo.titulo} (${capitulo.escenas.length} escenas)`);
  mkdirSync(SALIDA, { recursive: true });
  const dirTrabajo = join(TMP, capitulo.id);
  rmSync(dirTrabajo, { recursive: true, force: true });
  mkdirSync(dirTrabajo, { recursive: true });

  console.log("voz...");
  const voces = [];
  for (const e of capitulo.escenas) voces.push(await sintetizar(e.narracion));
  // Falla rápido, antes de grabar: la narración sola ya es una cota inferior de la duración.
  comprobarLimite(voces.reduce((a, v) => a + v.duracion + NARRACION.inicio + NARRACION.cola, 0));
  // Las diapositivas no dependen de la grabación: su ritmo se juzga ya, antes de gastar minutos grabando.
  const previo = capitulo.escenas.map((e, i) => ({ tipo: e.tipo, duracionVoz: voces[i].duracion }));
  const problemasPrevios = problemasDePlan(capitulo.id, previo, planificarEscenas(previo)).filter((p) => p.tipo === "diapositiva");
  if (problemasPrevios.length) throw new Error(`Ritmo de escenas inválido:\n - ${problemasPrevios.map((p) => p.mensaje).join("\n - ")}`);

  if (capitulo.antes) await capitulo.antes();
  console.log("grabación...");
  // La escala de captura es del NAVEGADOR (no del contexto): uno por escala, y solo los que se usen.
  /** @type {Map<number, import("playwright").Browser>} */
  const navegadores = new Map();
  const escenas = [];
  try {
    for (let i = 0; i < capitulo.escenas.length; i++) {
      const escena = capitulo.escenas[i];
      console.log(`  escena ${i + 1}/${capitulo.escenas.length} (${escena.tipo}${escena.ruta ? " " + escena.ruta : ""})`);
      const escala = escalaDeCaptura(escena);
      const navegador = navegadores.get(escala) ?? (await lanzarNavegador([`--force-device-scale-factor=${escala}`]));
      navegadores.set(escala, navegador);
      const grabacion = await grabarEscena(navegador, escena, { base: capitulo.base ?? base, dirTrabajo, indice: i, duracionVoz: voces[i].duracion });
      escenas.push({ escena, voz: voces[i], grabacion });
      if (escena.tipo !== "diapositiva") avisarSilencio(i + 1, voces[i].duracion + NARRACION.inicio + NARRACION.cola, grabacion.duracionUtil);
    }
  } finally {
    for (const n of navegadores.values()) await n.close();
  }

  console.log("composición...");
  const r = await componer(capitulo, escenas, { dirTrabajo, salida: join(SALIDA, capitulo.id), permitirCongelado });
  if (!conservar) rmSync(dirTrabajo, { recursive: true, force: true });
  console.log(`OK ${r.mp4} (${r.duracion.toFixed(1)} s, límite ${LIMITE_SEGUNDOS} s; ${(r.bytes / 1048576).toFixed(1)} MiB, límite ${PESO.maxMiB} MiB)`);
}

const args = process.argv.slice(2);
const objetivo = args.find((a) => !a.startsWith("--"));
const base = (args.find((a) => a.startsWith("--base="))?.slice(7) ?? BASE_URL_POR_DEFECTO).replace(/\/$/, "");
const conservar = args.includes("--conservar");
/** Degrada a aviso el error de pantalla congelada (solo para capítulos aún sin ajustar al ritmo nuevo). */
const permitirCongelado = args.includes("--permitir-congelado");
if (!objetivo) {
  console.error("Uso: node scripts/demo-video/generar.mjs <id-capitulo|todos> [--base=url] [--conservar] [--permitir-congelado]");
  process.exit(2);
}
try {
  const ids = objetivo === "todos" ? await listarCapitulos() : [objetivo];
  if (!ids.length) throw new Error("No hay capítulos en scripts/demo-video/capitulos/");
  // Con "todos" un fallo no oculta a los demás: se generan todos y se reporta cuáles fallaron y por qué.
  /** @type {{ id: string, motivo: string }[]} */
  const fallos = [];
  for (const id of ids) {
    try {
      await generarUno(id, base, conservar, permitirCongelado);
    } catch (e) {
      if (ids.length === 1) throw e;
      fallos.push({ id, motivo: e instanceof Error ? e.message : String(e) });
      console.error(`\nFALLÓ ${id}: ${fallos.at(-1)?.motivo}`);
    }
  }
  if (fallos.length) {
    console.error(`\n${fallos.length} de ${ids.length} capítulos fallaron:\n${fallos.map((f) => ` - ${f.id}`).join("\n")}`);
    process.exit(1);
  }
} catch (e) {
  console.error(`\nERROR: ${e instanceof Error ? e.message : e}`);
  process.exit(1);
}
