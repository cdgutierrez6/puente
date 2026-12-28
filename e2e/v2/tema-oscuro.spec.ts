import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { esperarMapaEstable, irA, EJEMPLOS_RUTAS_DINAMICAS, RUTAS_NUEVAS_R2, RUTAS_NUEVAS_R3 } from "../support/navegacion";
import { RUTA_SEGUIMIENTO_DEMO } from "../support/matriz";

/**
 * Contraste (axe `color-contrast`) de TODAS las rutas públicas en los temas que no son el claro, con
 * lo plegado abierto. La auditoría de la ronda 6 encontró texto claro sobre fondo blanco en cinco
 * pantallas que ningún E2E miraba en oscuro. Aquí se falla con cualquier nodo, sin filtrar impactos.
 */
const RUTAS = [
  "/",
  "/solicitar",
  "/solicitar?modo=escribir",
  "/mapa",
  "/seguimiento",
  RUTA_SEGUIMIENTO_DEMO,
  "/ayudar",
  "/ayudar/registro",
  "/recursos",
  "/demo",
  "/confianza",
  "/preguntas-frecuentes",
  "/ingresar",
  "/sos?elegir=pais#fuera-de-colombia",
  "/no-existe",
  ...RUTAS_NUEVAS_R2,
  ...RUTAS_NUEVAS_R3,
  ...EJEMPLOS_RUTAS_DINAMICAS,
];

const TEMAS = ["oscuro", "alto", "auto"] as const;

async function contrasteCorrecto(page: Page, estado: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  const nodos = violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(" ")} :: ${n.any[0]?.message ?? v.help}`));
  expect(nodos, `contraste insuficiente (${estado})`).toEqual([]);
}

/** Abre todo <details> menos el del menú (que tapa la página y se audita aparte). */
async function abrirPlegables(page: Page): Promise<void> {
  await page.locator("details:not(header details)").evaluateAll((els) => els.forEach((e) => ((e as HTMLDetailsElement).open = true)));
}

for (const tema of TEMAS) {
  test.describe(`contraste en tema ${tema}`, () => {
    test.use({ colorScheme: tema === "auto" ? "dark" : "light" });

    test.beforeEach(async ({ context, baseURL }) => {
      await context.addCookies([{ name: "puente_apariencia", value: tema, url: baseURL! }]);
    });

    for (const ruta of RUTAS) {
      test(ruta, async ({ page, vigilante }) => {
        if (ruta === "/no-existe") vigilante.permitirConsola(/404/);
        await irA(page, ruta);
        if (ruta === "/mapa") await esperarMapaEstable(page);
        await abrirPlegables(page);
        await contrasteCorrecto(page, ruta);
      });
    }

    test("menú abierto", async ({ page }) => {
      await irA(page, "/hoja-de-ruta");
      await page.locator("header summary").first().click();
      await expect(page.getByText("Apariencia", { exact: true })).toBeVisible();
      await contrasteCorrecto(page, "menú");
    });

    test("/solicitar con errores y municipios desplegados", async ({ page }) => {
      await irA(page, "/solicitar?modo=escribir");
      await page.getByRole("button", { name: "Probar la demo" }).click();
      await page.locator("#texto-error").waitFor();
      await page.getByRole("combobox", { name: /Municipio/ }).fill("Perei");
      await page.getByRole("listbox", { name: "Municipios sugeridos" }).waitFor();
      await contrasteCorrecto(page, "formulario desplegado");
    });

    test("/mapa con un detalle de zona abierto", async ({ page }) => {
      await irA(page, "/mapa");
      await esperarMapaEstable(page);
      await page.locator('.maplibregl-marker button:not([aria-label^="Grupo"])').first().press("Enter");
      await page.locator(".maplibregl-popup").waitFor();
      await contrasteCorrecto(page, "detalle del mapa");
    });
  });
}

test("los enlaces de la atribución del mapa miden al menos 24 px de alto", async ({ page }) => {
  await irA(page, "/mapa");
  await esperarMapaEstable(page);
  const enlaces = page.locator(".maplibregl-ctrl-attrib a");
  await expect(enlaces.first()).toBeVisible();
  for (const caja of await enlaces.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
    expect(caja).toBeGreaterThanOrEqual(24);
  }
});
