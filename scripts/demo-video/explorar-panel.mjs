// @ts-check
/**
 * Exploración del panel de coordinación en una instancia LOCAL (nunca producción).
 * Entra con el botón "Entrar como coordinador de ejemplo" (cuenta ficticia del seed demo).
 * Uso: node scripts/demo-video/explorar-panel.mjs [baseUrl]   (por defecto http://localhost:3921)
 */
import { lanzarNavegador } from "./lib/navegador.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const BASE = process.argv[2] ?? "http://localhost:3921";
if (!/^http:\/\/(localhost|127\.0\.0\.1):39\d\d$/.test(BASE)) throw new Error("Solo instancias locales 3921-3929");
const salida = resolve(RAIZ, "test-results/demo-video");
mkdirSync(salida, { recursive: true });

const browser = await lanzarNavegador();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
await page.goto(BASE + "/ingresar", { waitUntil: "networkidle", timeout: 90000 });
await page.getByRole("button", { name: /coordinador de ejemplo/i }).click();
await page.waitForURL(/\/panel/, { timeout: 90000 });
const informe = [];
const volcar = async (/** @type {string} */ ruta) => {
  await page.goto(BASE + ruta, { waitUntil: "networkidle", timeout: 90000 });
  const d = await page.evaluate(() => ({
    h: [...document.querySelectorAll("h1,h2,h3")].map((e) => e.textContent?.trim()).slice(0, 20),
    acciones: [...document.querySelectorAll("a,button")].map((e) => `${e.textContent?.trim().slice(0, 40)}${e.getAttribute("href") ? " -> " + e.getAttribute("href") : ""}`).slice(0, 40),
    texto: document.body.innerText.slice(0, 2200),
  }));
  informe.push({ ruta, urlFinal: page.url().replace(BASE, ""), ...d });
};
for (const r of ["/panel", "/panel/tablero", "/panel/zonas", "/panel/sugerencias", "/panel/organizaciones"]) await volcar(r);
// primer caso de la lista y primera conversación, si existen
const enlaces = informe.flatMap((i) => i.acciones).filter((a) => /\/panel\/(relay|caso)/.test(a));
writeFileSync(resolve(salida, "exploracion-panel.json"), JSON.stringify(informe, null, 2));
console.log(informe.map((i) => `${i.ruta} -> ${i.urlFinal}`).join("\n"), "\nenlaces:", enlaces.slice(0, 4));
await page.screenshot({ path: resolve(salida, "panel-explorado.png") });
await browser.close();
