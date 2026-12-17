import { expect, test } from "../support/fixtures";
import { VISTA_ESCRITORIO } from "../support/matriz";
import { ARCHIVO_SESION } from "../support/sesion";

/** TC-AUTH-NAV: el cierre de sesión realmente cierra, y una ruta privada exige sesión. */
test.use({ viewport: { width: VISTA_ESCRITORIO.ancho, height: VISTA_ESCRITORIO.alto } });

test("tras «Salir» no se puede volver al panel", async ({ browser, baseURL }) => {
  // Copia de la sesión en un contexto propio: cerrarla aquí no afecta a los demás specs.
  const contexto = await browser.newContext({ baseURL, storageState: ARCHIVO_SESION });
  const page = await contexto.newPage();

  await page.goto("/panel");
  await expect(page.getByRole("heading", { level: 1, name: /Coordinación/ })).toBeVisible();

  await page.getByRole("button", { name: "Salir" }).click();
  await page.waitForURL("**/ingresar");
  // La cookie de sesión debe haberse borrado; si no, el siguiente goto pasaría por carrera, no por diseño.
  await expect.poll(async () => (await contexto.cookies()).some((c) => c.name === "authjs.session-token")).toBe(false);

  await page.goto("/panel");
  await expect(page).toHaveURL(/\/ingresar/);
  await page.goBack();
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/ingresar/);

  await contexto.close();
});

test("con sesión, un VOLUNTARIO no existe en demo: el coordinador ve las secciones de coordinación", async ({ page }) => {
  await page.goto("/panel");
  const nav = page.getByRole("navigation", { name: "Panel de coordinación" });
  for (const seccion of ["Casos", "Tablero", "Zonas", "Mapa", "Sugerencias", "Organizaciones"]) {
    await expect(nav.getByRole("link", { name: seccion })).toBeVisible();
  }
});
