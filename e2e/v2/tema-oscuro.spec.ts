import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page } from "@playwright/test";
import { contraste, colorARgb } from "../../src/__tests__/diseno/utiles";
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

/** Lo que el layout pone en <html> y el fondo que debe verse: sin esto, axe podría pasar sobre el claro. */
const PAPEL_OSCURO = "rgb(18, 19, 15)";
const APLICADO: Record<(typeof TEMAS)[number], { atributo: string; valor: string; fondo: string }> = {
  oscuro: { atributo: "data-tema", valor: "oscuro", fondo: PAPEL_OSCURO },
  alto: { atributo: "data-contraste", valor: "alto", fondo: "rgb(255, 255, 255)" },
  auto: { atributo: "data-apariencia", valor: "auto", fondo: PAPEL_OSCURO }, // con el sistema en oscuro
};

async function abrir(page: Page, ruta: string, tema: (typeof TEMAS)[number]): Promise<void> {
  await irA(page, ruta);
  const { atributo, valor, fondo } = APLICADO[tema];
  await expect(page.locator("html")).toHaveAttribute(atributo, valor);
  await expect(page.locator("body")).toHaveCSS("background-color", fondo);
}

/** Contraste WCAG entre dos colores calculados por el navegador. */
function contrasteCss(a: string, b: string): number {
  const hex = (css: string) => {
    const rgb = colorARgb(css);
    if (!rgb) throw new Error(`Color no soportado: ${css}`);
    return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
  };
  return contraste(hex(a), hex(b));
}

const estilo = (e: Element, propiedad: string) => getComputedStyle(e).getPropertyValue(propiedad);

async function ponerTema(context: BrowserContext, tema: string, baseURL: string): Promise<void> {
  await context.addCookies([{ name: "puente_apariencia", value: tema, url: baseURL }]);
}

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
      await ponerTema(context, tema, baseURL!);
    });

    for (const ruta of RUTAS) {
      test(ruta, async ({ page, vigilante }) => {
        if (ruta === "/no-existe") vigilante.permitirConsola(/404/);
        await abrir(page, ruta, tema);
        if (ruta === "/mapa") await esperarMapaEstable(page);
        await abrirPlegables(page);
        await contrasteCorrecto(page, ruta);
      });
    }

    test("menú abierto", async ({ page }) => {
      await abrir(page, "/hoja-de-ruta", tema);
      await page.locator("header summary").first().click();
      await expect(page.getByText("Apariencia", { exact: true })).toBeVisible();
      await contrasteCorrecto(page, "menú");
    });

    test("/solicitar con errores y municipios desplegados", async ({ page }) => {
      await abrir(page, "/solicitar?modo=escribir", tema);
      await page.getByRole("button", { name: "Enviar con datos ficticios" }).click();
      await page.locator("#texto-error").waitFor();
      await page.getByRole("combobox", { name: /Municipio/ }).fill("Perei");
      await page.getByRole("listbox", { name: "Municipios sugeridos" }).waitFor();
      await contrasteCorrecto(page, "formulario desplegado");
    });

    test("/mapa con un detalle de zona abierto", async ({ page }) => {
      await abrir(page, "/mapa", tema);
      await esperarMapaEstable(page);
      await page.locator('.maplibregl-marker button:not([aria-label^="Grupo"])').first().press("Enter");
      await page.locator(".maplibregl-popup").waitFor();
      await contrasteCorrecto(page, "detalle del mapa");
    });
  });
}

test.describe("indicadores que axe no mide (WCAG 1.4.11) en oscuro", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await ponerTema(context, "oscuro", baseURL!);
  });

  test("la opción activa del municipio se distingue de la lista", async ({ page }) => {
    await abrir(page, "/solicitar?modo=escribir", "oscuro");
    const campo = page.getByRole("combobox", { name: /Municipio/ });
    await campo.fill("San");
    const lista = page.getByRole("listbox", { name: "Municipios sugeridos" });
    await lista.waitFor();
    await campo.press("ArrowDown");
    const activa = lista.locator('[role="option"][aria-selected="true"]');
    const borde = await activa.evaluate(estilo, "border-top-color");
    expect(contrasteCss(borde, await lista.evaluate(estilo, "background-color"))).toBeGreaterThanOrEqual(3);
  });

  test("el avance del recorrido se distingue de su pista", async ({ page }) => {
    await abrir(page, "/demo", "oscuro");
    const pista = page.getByRole("progressbar");
    const relleno = await pista.locator("div").evaluate(estilo, "background-color");
    expect(contrasteCss(relleno, await pista.evaluate(estilo, "background-color"))).toBeGreaterThanOrEqual(3);
  });
});

test.describe("automático con «más contraste» del sistema", () => {
  test.use({ colorScheme: "dark" });

  test("manda el alto contraste claro, sin restos oscuros", async ({ page, context, baseURL }) => {
    await ponerTema(context, "auto", baseURL!);
    await page.emulateMedia({ contrast: "more" });
    await irA(page, "/solicitar?modo=escribir");
    await expect(page.locator("html")).toHaveAttribute("data-apariencia", "auto");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await contrasteCorrecto(page, "auto con más contraste");
  });
});

test("los enlaces de la atribución del mapa miden al menos 24 px de alto", async ({ page }) => {
  await irA(page, "/mapa");
  await esperarMapaEstable(page);
  const enlaces = page.locator(".maplibregl-ctrl-attrib a");
  // La licencia obliga a los dos créditos, no a "alguno".
  for (const dominio of ["maplibre.org", "openstreetmap.org"]) {
    await expect(page.locator(`.maplibregl-ctrl-attrib a[href*="${dominio}"]`)).toBeVisible();
  }
  for (const caja of await enlaces.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
    expect(caja).toBeGreaterThanOrEqual(24);
  }
});
