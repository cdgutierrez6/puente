// @ts-check
/** Exploración local: tomar un caso de ejemplo y abrir la conversación mediada. Solo instancia local. */
import { lanzarNavegador } from "./lib/navegador.mjs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const BASE = process.argv[2] ?? "http://localhost:3921";
if (!/^http:\/\/(localhost|127\.0\.0\.1):39\d\d$/.test(BASE)) throw new Error("Solo instancias locales 3921-3929");
const browser = await lanzarNavegador();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
await page.goto(BASE + "/ingresar", { waitUntil: "networkidle", timeout: 90000 });
await page.getByRole("button", { name: /coordinador de ejemplo/i }).click();
await page.waitForURL(/\/panel/, { timeout: 90000 });
const relayLinks = await page.$$eval("a[href*='relay']", (a) => a.map((x) => x.getAttribute("href")));
console.log("relay links en lista:", relayLinks.slice(0, 3));
await page.getByRole("button", { name: "Tomar caso" }).first().click();
await page.waitForTimeout(3000);
console.log("TRAS TOMAR:", (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ").slice(600, 1500));
console.log("links:", await page.$$eval("a", (a) => a.map((x) => x.textContent?.trim() + "->" + x.getAttribute("href")).filter((s) => /relay|mensaj|convers/i.test(s)).slice(0, 5)));
await page.screenshot({ path: resolve(RAIZ, "test-results/demo-video/tras-tomar.png") });
await browser.close();
