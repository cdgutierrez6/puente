import { expect, test } from "../support/fixtures";
import { esperarMapaEstable, irA } from "../support/navegacion";
import { VISTA_MOVIL, ZONAS_MINIMAS_DEMO } from "../support/matriz";

/**
 * Mapa público. Invariantes: el seed demo publica zonas suficientes, NINGUNA zona publicada
 * tiene menos de 5 solicitudes (k-anonimato), el mapa se dibuja y degrada con honestidad cuando
 * fallan los tiles o la API. Los tiles reales se interceptan (ver support/fixtures.ts).
 */

const K_ANONIMATO = 5;

test("el seed demo publica al menos 5 zonas y ninguna rompe el k-anonimato", async ({ request }) => {
  const resp = await request.get("/api/mapa");
  expect(resp.status()).toBe(200);
  const { data } = (await resp.json()) as { data: Array<{ codMpio: string; total: number }> };

  expect(data.length).toBeGreaterThanOrEqual(ZONAS_MINIMAS_DEMO);
  for (const zona of data) {
    expect(zona.total, `la zona ${zona.codMpio} se publicó con menos de k=${K_ANONIMATO}`).toBeGreaterThanOrEqual(K_ANONIMATO);
  }
});

test("el mapa dibuja el lienzo y la tabla equivalente lista las mismas zonas", async ({ page }) => {
  const zonasApi = page.waitForResponse((r) => r.url().endsWith("/api/mapa"));
  await irA(page, "/mapa");
  const { data } = (await (await zonasApi).json()) as { data: unknown[] };

  // WebGL por software (CI sin GPU) tarda en pintar: se espera la condición, con tope generoso.
  await esperarMapaEstable(page);
  const filas = page.getByRole("region", { name: "Tabla de zonas, desplazable" }).locator("tbody tr");
  await expect(filas).toHaveCount(data.length);
  expect(await filas.count()).toBeGreaterThanOrEqual(ZONAS_MINIMAS_DEMO);
  // Mismo contenido que el lienzo, en una forma que el lector de pantalla sí recorre.
  await expect(filas.first().locator("th[scope=row]")).not.toBeEmpty();
});

test.describe("con los tiles caídos", () => {
  test.use({ tiles: "caidos" });

  test("avisa, y las zonas siguen disponibles en la tabla", async ({ page, vigilante }) => {
    vigilante.permitirConsola(/Failed to load resource|ERR_FAILED|tile/i);
    await irA(page, "/mapa");
    await expect(page.getByRole("status").filter({ hasText: "No se pudo cargar el fondo del mapa" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Tabla de zonas, desplazable" }).locator("tbody tr").first()).toBeVisible();
  });
});

test.describe("con la API de zonas caída", () => {
  test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

  test("muestra el error con reintento y se recupera sin recargar", async ({ page, vigilante }) => {
    vigilante.permitirConsola(/Failed to load resource|500/);
    vigilante.permitir5xx(/\/api\/mapa/);

    let caida = true;
    await page.route("**/api/mapa", (ruta) => (caida ? ruta.fulfill({ status: 500, body: "{}" }) : ruta.continue()));

    await page.goto("/mapa");
    const alerta = page.getByRole("alert").filter({ hasText: "No pudimos cargar el mapa" });
    await expect(alerta).toBeVisible();
    await expect(alerta).toContainText("123"); // la salida de emergencia no desaparece con el error

    caida = false;
    await alerta.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByRole("region", { name: "Tabla de zonas, desplazable" })).toBeVisible();
    await expect(alerta).toHaveCount(0);
  });
});
