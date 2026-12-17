import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { esperarMapaEstable, irA } from "../support/navegacion";
import { MATRIZ, VISTA_MOVIL, ZONAS_MINIMAS_DEMO } from "../support/matriz";

/**
 * Calidad del mapa en navegador real: lo que un revisor solo ve mirando la pantalla.
 *  - Sin scroll horizontal en ninguna vista de la matriz (regresión: <main> sin `w-full`).
 *  - Los marcadores se ven, no se solapan y cumplen el objetivo mínimo táctil (WCAG 2.5.8).
 *  - Se operan con teclado: foco visible, Enter abre el detalle, Escape lo cierra, sin paradas mudas.
 *  - La lista (tabla) y el lienzo cuentan las MISMAS zonas.
 * Los tiles se interceptan (support/fixtures.ts): estos tests no dependen de un servidor ajeno.
 */

const MARCADORES = ".maplibregl-marker button";
/** Marcador de UNA zona (el de un grupo también menciona "solicitudes", de ahí el :not). */
const ZONA_INDIVIDUAL = `${MARCADORES}:not([aria-label^="Grupo"])`;
const OBJETIVO_MINIMO_PX = 24; // WCAG 2.5.8

/** Zonas que representa un marcador: 1 si es una zona, N si es un grupo ("Grupo de N zonas cercanas..."). */
function zonasQueRepresenta(etiqueta: string): number {
  const grupo = /^Grupo de (\d+) zonas/.exec(etiqueta);
  return grupo ? Number(grupo[1]) : 1;
}

for (const vista of MATRIZ) {
  test(`/mapa no desborda horizontalmente en ${vista.nombre}`, async ({ page }) => {
    await page.setViewportSize({ width: vista.ancho, height: vista.alto });
    await irA(page, "/mapa");
    await esperarMapaEstable(page);

    const { desborde, lienzo } = await page.evaluate(() => ({
      desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      lienzo: document.querySelector("canvas.maplibregl-canvas")!.getBoundingClientRect().right,
    }));
    expect(desborde, "scroll horizontal en la página").toBeLessThanOrEqual(0);
    expect(lienzo, "el lienzo del mapa se sale de la pantalla").toBeLessThanOrEqual(vista.ancho);
  });
}

test.describe("marcadores en móvil", () => {
  test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

  test("se ven, miden >= 24 px, no se solapan y dicen su nivel con texto", async ({ page }) => {
    await irA(page, "/mapa");
    await esperarMapaEstable(page);

    const botones = page.locator(MARCADORES);
    expect(await botones.count()).toBeGreaterThan(0);

    const cajas = await botones.evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { etiqueta: el.getAttribute("aria-label") ?? "", x: r.x, y: r.y, w: r.width, h: r.height };
      }),
    );

    for (const c of cajas) {
      expect(c.etiqueta, "marcador sin nombre accesible").not.toBe("");
      expect(Math.min(c.w, c.h), `objetivo pequeño: ${c.etiqueta}`).toBeGreaterThanOrEqual(OBJETIVO_MINIMO_PX);
      // El nivel va en el nombre (texto), no solo en el color/forma.
      expect(c.etiqueta).toMatch(/Crítica|Alta demanda|Activa|Grupo de/);
    }
    for (let i = 0; i < cajas.length; i++) {
      for (let j = i + 1; j < cajas.length; j++) {
        const a = cajas[i];
        const b = cajas[j];
        const solapan = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
        expect(solapan, `se solapan «${a.etiqueta}» y «${b.etiqueta}»`).toBe(false);
      }
    }
  });

  test("el lienzo y la tabla cuentan las mismas zonas (grupos incluidos)", async ({ page }) => {
    await irA(page, "/mapa");
    await esperarMapaEstable(page);

    const etiquetas = await page.locator(MARCADORES).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? ""));
    const enMapa = etiquetas.reduce((suma, e) => suma + zonasQueRepresenta(e), 0);
    const filas = page.getByRole("region", { name: "Tabla de zonas, desplazable" }).locator("tbody tr");
    await expect(filas).toHaveCount(enMapa);
    expect(enMapa).toBeGreaterThanOrEqual(ZONAS_MINIMAS_DEMO);
  });

  test("activar un grupo acerca el mapa y separa sus zonas", async ({ page }) => {
    await irA(page, "/mapa");
    await esperarMapaEstable(page);

    const grupo = page.getByRole("button", { name: /^Grupo de \d+ zonas/ }).first();
    // El seed demo concentra 3 municipios de Risaralda: sin grupo no habría nada que probar.
    await expect(grupo).toBeVisible();
    const antes = await page.locator(MARCADORES).count();
    await grupo.click();
    await expect.poll(async () => page.locator(MARCADORES).count(), { timeout: 15_000 }).toBeGreaterThan(antes);
  });

  test("con teclado: sin paradas mudas, Enter abre el detalle y Escape lo cierra", async ({ page }) => {
    await irA(page, "/mapa");
    await esperarMapaEstable(page);

    // MapLibre hace tabulable el contenedor de cada marcador; aquí no debe quedar ninguna parada fuera del <button>.
    expect(await page.locator(".maplibregl-marker[tabindex]").count()).toBe(0);

    const zona = page.locator(ZONA_INDIVIDUAL).first();
    await zona.focus();
    await expect(zona).toBeFocused();

    // Foco visible: el doble aro lo pinta `.marcador-zona:focus-visible` en mapa.css.
    const sombra = await zona.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(sombra, "el marcador enfocado no muestra aro de foco").toContain("rgb(29, 78, 216)");

    const nombre = ((await zona.getAttribute("aria-label")) ?? "").split(":")[0];
    await page.keyboard.press("Enter");
    const detalle = page.locator(".maplibregl-popup");
    await expect(detalle).toContainText(nombre);
    // Una sola vez abierto (regresión: Enter + click sintético lo abrían y cerraban a la vez).
    await expect(detalle).toHaveCount(1);

    await page.keyboard.press("Escape");
    await expect(detalle).toHaveCount(0);
  });

  test("axe sin violaciones con el detalle de una zona abierto", async ({ page }, info) => {
    await irA(page, "/mapa");
    await esperarMapaEstable(page);
    await page.locator(ZONA_INDIVIDUAL).first().click();
    await expect(page.locator(".maplibregl-popup")).toBeVisible();
    await expectAccesible(page, info);
  });
});

test.describe("estado vacío", () => {
  test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

  test("explica el piso de k-anonimato, conserva el 123 y no desborda", async ({ page }) => {
    await page.route("**/api/mapa", (ruta) => ruta.fulfill({ json: { data: [] } }));
    await page.goto("/mapa");
    await expect(page.getByRole("heading", { name: "Aún no hay zonas para mostrar" })).toBeVisible();
    await expect(page.getByText("al menos 5 solicitudes activas")).toBeVisible();
    await expect(page.getByRole("region", { name: "Aún no hay zonas para mostrar" })).toContainText("llama al 123");
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(desborde).toBeLessThanOrEqual(0);
  });
});
