import { expect, type Page } from "@playwright/test";

/**
 * Señal de "la página terminó de pintar lo que importa", por ruta. No se usa `networkidle`: el
 * mapa mantiene tráfico propio (zonas, tiles) y nunca queda en reposo, así que esperarlo agota el
 * timeout sin que haya ningún fallo real. Esperar un elemento concreto es más rápido y dice
 * QUÉ faltó cuando falla.
 */
const SENAL_DE_LISTO: Record<string, (page: Page) => ReturnType<Page["locator"]>> = {
  "/mapa": (page) => page.getByRole("region", { name: "Tabla de zonas, desplazable" }),
  "/solicitar": (page) => page.locator("#texto"),
};

/** Navega y espera a que el contenido principal (o la señal propia de la ruta) esté visible. */
export async function irA(page: Page, ruta: string): Promise<void> {
  await page.goto(ruta);
  const rutaSinQuery = ruta.split(/[?#]/)[0];
  const senal = SENAL_DE_LISTO[rutaSinQuery];
  await expect(senal ? senal(page) : page.locator("main").first()).toBeVisible();
}

/**
 * Espera a que el mapa deje de moverse (el ajuste inicial de encuadre es animado). Auditar o medir
 * con los marcadores en vuelo da resultados distintos en cada corrida; la condición es "los
 * marcadores llevan dos muestras seguidas en el mismo sitio", no un sleep.
 */
export async function esperarMapaEstable(page: Page): Promise<void> {
  await expect(page.locator("canvas.maplibregl-canvas")).toBeVisible({ timeout: 20_000 });
  let anterior = "";
  await expect
    .poll(
      async () => {
        const actual = await page.locator(".maplibregl-marker").evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect()).map((r) => `${Math.round(r.x)},${Math.round(r.y)}`).join("|"),
        );
        const estable = actual !== "" && actual === anterior;
        anterior = actual;
        return estable;
      },
      { timeout: 20_000, intervals: [250] },
    )
    .toBe(true);
}
