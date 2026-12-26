// @ts-check
/**
 * Exploración de solo lectura de la demo pública: visita cada ruta, guarda estado HTTP, título,
 * encabezados, botones/enlaces y un extracto del texto. No envía formularios ni inicia sesión.
 * Uso: node scripts/demo-video/explorar.mjs [baseUrl]
 */
import { lanzarNavegador } from "./lib/navegador.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const BASE = process.argv[2] ?? "https://puente-ayuda.vercel.app";
const RUTAS = ["/", "/sos", "/sos/atrapado", "/sos/cerca", "/solicitar", "/mapa", "/seguimiento/ejemplo", "/para-empresas", "/apoyar", "/transparencia", "/hoja-de-ruta", "/recursos", "/recursos/prepara-tu-telefono", "/confianza", "/preguntas-frecuentes", "/demo", "/demo/panel", "/ayudar", "/buscar-persona", "/ingresar", "/panel"];

const salida = resolve(RAIZ, "test-results/demo-video");
mkdirSync(salida, { recursive: true });
const browser = await lanzarNavegador();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const informe = [];
for (const ruta of RUTAS) {
  try {
    const r = await page.goto(BASE + ruta, { waitUntil: "networkidle", timeout: 45000 });
    const datos = await page.evaluate(() => ({
      titulo: document.title,
      h: [...document.querySelectorAll("h1,h2,h3")].map((e) => e.textContent?.trim()).slice(0, 25),
      acciones: [...document.querySelectorAll("a,button")].map((e) => `${e.tagName}:${e.textContent?.trim().slice(0, 50)}${e.getAttribute("href") ? " -> " + e.getAttribute("href") : ""}`).slice(0, 30),
      texto: document.body.innerText.slice(0, 1800),
    }));
    informe.push({ ruta, estado: r?.status(), urlFinal: page.url().replace(BASE, ""), ...datos });
  } catch (e) {
    informe.push({ ruta, error: String(e).slice(0, 120) });
  }
}
await browser.close();
writeFileSync(resolve(salida, "exploracion.json"), JSON.stringify(informe, null, 2));
for (const i of informe) console.log(i.ruta, i.estado ?? i.error, "->", i.urlFinal ?? "");
