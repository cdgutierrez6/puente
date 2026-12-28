// @ts-check
/**
 * Grabador de escenas con Playwright (recordVideo). Una escena = un contexto con video propio.
 * Devuelve el .webm y cuántos segundos iniciales hay que recortar (carga de la página).
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { MOVIL } from "./config.mjs";
import { escalaDeCaptura, focosDe } from "./camara.mjs";
import { comprobarTamanoVideo, tamanoVideoEsperado, viewportEscritorio } from "./captura.mjs";
import { exigirPantallaSinDatosPersonales } from "./privacidad.mjs";
import { crearAyudas, SCRIPT_CURSOR } from "./ayudas.mjs";
import { renderDiapositiva } from "./diapositivas.mjs";
import { duracionDe, dimensionesDe } from "./proc.mjs";

/** Script que inserta una hoja de estilos en cuanto existe el documento (antes del primer pintado). */
const scriptCss = (/** @type {string} */ css) => `(() => {
  const poner = () => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)}; (document.head || document.documentElement).appendChild(s); };
  if (document.documentElement) poner(); else addEventListener('DOMContentLoaded', poner);
})();`;

const dormir = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
/** Tiempo que se graba una diapositiva (se revela escalonada); el compositor congela el último fotograma. */
const GRABACION_DIAPOSITIVA_MS = 4800;
/** Margen para no dejar escapar el primer fotograma en blanco al recortar. */
const MARGEN_RECORTE_S = 0.25;

/**
 * @typedef {object} Grabacion
 * @property {string} archivo .webm copiado a la carpeta de trabajo
 * @property {number} recorteInicial segundos a saltar al inicio
 * @property {number} duracionUtil segundos de grabación aprovechables
 * @property {{ ancho: number, alto: number }} dimensiones tamaño del cuadro grabado
 * @property {import("./camara.mjs").Foco[]} [focos] qué se enfocó y cuándo (segundos ya recortados); mueve la cámara
 */

/**
 * @param {import("playwright").Browser} navegador
 * @param {import("./capitulo.mjs").Escena} escena
 * @param {{ base: string, dirTrabajo: string, indice: number, duracionVoz?: number }} contexto
 * @returns {Promise<Grabacion>}
 */
export async function grabarEscena(navegador, escena, { base, dirTrabajo, indice, duracionVoz = 0 }) {
  const movil = escena.tipo === "movil";
  // `dimensiones` = viewport CSS (sirve para la proporción). El cuadro GRABADO es CAPTURA.escala veces mayor
  // porque el navegador se lanza con --force-device-scale-factor (ver config.mjs); si el tamaño del
  // video no coincide con ese cuadro, queda gris. Se vigila abajo: tras grabar se mide el .webm con ffprobe
  // y se compara con tamanoVideoEsperado (captura.mjs, con test).
  const dimensiones = movil ? { ancho: MOVIL.ancho, alto: MOVIL.alto } : viewportEscritorio(escena.zoom);
  const escala = escalaDeCaptura(escena);
  const esperado = tamanoVideoEsperado(dimensiones, escala);
  const tamanoVideo = { width: esperado.ancho, height: esperado.alto };
  const dirVideo = join(dirTrabajo, `raw-${indice}`);
  mkdirSync(dirVideo, { recursive: true });

  const ctx = await navegador.newContext({
    viewport: { width: dimensiones.ancho, height: dimensiones.alto },
    deviceScaleFactor: escala,
    isMobile: movil,
    hasTouch: movil,
    locale: "es-CO",
    timezoneId: "America/Bogota",
    recordVideo: { dir: dirVideo, size: tamanoVideo },
    ...(escena.userAgent ? { userAgent: escena.userAgent } : {}),
    ...(escena.ubicacion ? { geolocation: escena.ubicacion, permissions: ["geolocation"] } : {}),
  });
  try {
    // El indicador flotante de `next dev` ("N") aparece en las instancias locales y no es parte de la app.
    await ctx.addInitScript(scriptCss("nextjs-portal { display: none !important; }"));
    if (escena.tipo !== "diapositiva") await ctx.addInitScript(SCRIPT_CURSOR);
    if (escena.initScript) await ctx.addInitScript(escena.initScript);
    if (escena.scriptInicial) await ctx.addInitScript(escena.scriptInicial);
    if (escena.css) await ctx.addInitScript(scriptCss(escena.css));
    const t0 = Date.now(); // el video arranca al crearse la página
    const pagina = await ctx.newPage();
    if (escena.tipo === "diapositiva") {
      if (!escena.diapositiva) throw new Error(`escena ${indice}: tipo "diapositiva" exige el campo diapositiva`);
      await pagina.setContent(renderDiapositiva(escena.diapositiva), { waitUntil: "load" });
    } else {
      const ayudas = crearAyudas(pagina, escena.base ?? base);
      if (escena.preparar) await escena.preparar(pagina, ayudas); // dueño de la navegación; todo esto se recorta
      else await ayudas.irA(escena.ruta ?? "/");
    }
    const recorte = (Date.now() - t0) / 1000 + MARGEN_RECORTE_S;
    if (escena.tipo === "diapositiva") await dormir(GRABACION_DIAPOSITIVA_MS);
    else if (escena.acciones) await escena.acciones(pagina, crearAyudas(pagina, escena.base ?? base, duracionVoz));
    else await dormir(1500);
    await dormir(400);
    // Las diapositivas son HTML propio del generador, sin datos de la app: no se revisan.
    if (escena.tipo !== "diapositiva") await exigirPantallaSinDatosPersonales(pagina, `escena ${indice + 1} (${escena.ruta ?? "sin ruta"})`);
    const focos = focosDe(pagina).map((x) => ({ ...x, t: (x.en - t0) / 1000 - recorte }));
    const video = pagina.video();
    await ctx.close(); // cierra y vuelca el .webm
    if (!video) throw new Error("Playwright no produjo video");
    const destino = join(dirTrabajo, `escena-${indice}.webm`);
    copyFileSync(await video.path(), destino);
    const total = await duracionDe(destino);
    comprobarTamanoVideo(await dimensionesDe(destino), esperado, `escena ${indice + 1}`);
    return { archivo: destino, recorteInicial: recorte, duracionUtil: Math.max(0.5, total - recorte), dimensiones, focos };
  } catch (e) {
    await ctx.close().catch(() => undefined);
    throw e;
  }
}
