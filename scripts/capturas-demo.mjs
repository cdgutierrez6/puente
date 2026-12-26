/**
 * Genera las capturas de la portada (public/capturas) desde una demo en marcha con datos de ejemplo.
 * Uso: PUENTE_CAPTURAS_URL=http://127.0.0.1:3941 node scripts/capturas-demo.mjs
 * La app debe estar en PUENTE_MODO=demo y PUENTE_UI=v2. Lista y tamaño: CAPTURAS en
 * src/content/participar.ts (un test falla si falta algún archivo).
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const BASE = process.env.PUENTE_CAPTURAS_URL ?? "http://127.0.0.1:3000";
const ejecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

/** `preparar` deja la pantalla en lo que la captura debe contar. */
const CAPTURAS = [
  {
    archivo: "pedir-ayuda.png",
    ruta: "/solicitar",
    async preparar(page) {
      // selectOption reintenta hasta que la lista de departamentos termine de cargar.
      await page.getByLabel("Departamento", { exact: false }).selectOption({ label: "ANTIOQUIA" });
      // El municipio es un buscador (combobox): se escribe y se elige de la lista.
      await page.getByRole("combobox", { name: /Municipio/ }).fill("Medell");
      await page.getByRole("option", { name: /Medell/i }).first().click();
      await page.getByRole("button", { name: "Siguiente" }).click();
      await page.getByRole("heading", { name: /Qué necesitas/ }).evaluate((h) => h.scrollIntoView());
    },
  },
  {
    archivo: "mapa.png",
    ruta: "/mapa",
    async preparar(page) {
      await page.locator(".marcador-zona").first().waitFor();
      await page.getByRole("region", { name: /Mapa de zonas/ }).evaluate((m) => m.scrollIntoView());
    },
  },
  { archivo: "sos.png", ruta: "/sos", async preparar() {} },
];

await mkdir("public/capturas", { recursive: true });
const navegador = await chromium.launch(ejecutable ? { executablePath: ejecutable } : {});
try {
  // deviceScaleFactor 1: el tamaño del archivo es el declarado en participar.ts y pesa poco.
  const pagina = await navegador.newPage({ viewport: { width: 390, height: 780 }, locale: "es-CO" });
  for (const { archivo, ruta, preparar } of CAPTURAS) {
    await pagina.goto(BASE + ruta, { waitUntil: "load" });
    await preparar(pagina);
    // El indicador de desarrollo de Next no es parte del producto.
    await pagina.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await pagina.waitForTimeout(1500);
    await pagina.screenshot({ path: `public/capturas/${archivo}` });
  }
} finally {
  await navegador.close();
}
