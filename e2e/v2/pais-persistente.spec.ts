import { expect, test } from "../support/fixtures";
import { irA } from "../support/navegacion";

/** El país elegido acompaña a la persona, y lo que arregló la ronda 2 en /sos/atrapado y /solicitar. */
test.describe("país persistente y recorrido de la ronda 2", () => {
  test("un enlace cualquiera del sitio conserva ?pais= y el mapa no ofrece el 123", async ({ page }) => {
    await irA(page, "/mapa?pais=MX");
    await expect(page.locator('a[href="tel:123"]')).toHaveCount(0);
    await expect(page.getByRole("main").locator('a[href="tel:911"]').first()).toBeVisible();
    // Un enlace que NO pasa por el hook del shell: lo resuelve ConservarPais.
    const enlace = page.locator('footer a[href^="/"]:not([href*="?"])').first();
    const destino = await enlace.getAttribute("href");
    await enlace.click();
    await expect(page).toHaveURL(new RegExp(`${destino}\\?pais=MX`));
    await expect(page.getByRole("region", { name: "Aviso de seguridad" }).locator('a[href="tel:123"]')).toHaveCount(0);
  });

  test("/recursos fuera de Colombia conserva la lista y dice que es de Colombia", async ({ page }) => {
    await irA(page, "/recursos?pais=MX");
    await expect(page.getByText("Las líneas de esta lista son de Colombia.")).toBeVisible();
    await expect(page.getByRole("main").locator('a[href="tel:123"]').first()).toBeVisible();
  });

  test("/sos/atrapado permite cambiar de país y volver a Colombia", async ({ page }) => {
    await irA(page, "/sos/atrapado");
    const cambiar = page.getByRole("main").locator("summary", { hasText: "¿No estás en Colombia?" });
    await cambiar.click();
    await page.getByRole("main").getByRole("link", { name: "México", exact: true }).click();
    await expect(page).toHaveURL(/pais=MX/);
    await expect(page.getByRole("main").locator('a[href="tel:911"]').first()).toBeVisible();
    await cambiar.click();
    await page.getByRole("main").getByRole("link", { name: "Colombia", exact: true }).click();
    await expect(page).toHaveURL(/\/sos\/atrapado$/);
  });

  test("/sos/atrapado abre la ubicación y la letra grande sin salir de la página", async ({ page }) => {
    await irA(page, "/sos/atrapado");
    const enPagina = page.getByRole("main").locator("a[data-en-pagina]");
    await expect(enPagina).not.toHaveCount(0);
    for (const enlace of await enPagina.all()) {
      await enlace.click();
      await expect(page).toHaveURL(/\/sos\/atrapado(#.*)?$/);
    }
  });

  test("/solicitar en demo: 4 pasos y detalle en 'Otra cosa'", async ({ page }) => {
    await irA(page, "/solicitar");
    await expect(page.getByText("Paso 1 de 4")).toBeVisible();
    const departamento = page.getByLabel("Departamento");
    const caldas = departamento.locator("option", { hasText: /^caldas$/i });
    await expect(caldas).toHaveCount(1);
    await departamento.selectOption((await caldas.getAttribute("value"))!);
    const municipio = page.getByLabel(/^Municipio/);
    if ((await municipio.evaluate((el) => el.tagName)) === "SELECT") {
      const manizales = municipio.locator("option", { hasText: /^manizales$/i });
      await municipio.selectOption((await manizales.getAttribute("value"))!);
    } else {
      await municipio.fill("Manizales");
      await page.getByRole("option", { name: /manizales/i }).first().click();
    }
    await page.getByRole("button", { name: "Siguiente" }).click();
    await page.getByText("Otra cosa", { exact: true }).click();
    await page.getByLabel(/Qué otra cosa necesitas/).fill("[Ejemplo] pañales");
    await expect(page.getByLabel(/Qué otra cosa necesitas/)).toHaveValue("[Ejemplo] pañales");
  });

  test("/solicitar escribiendo ofrece municipios de todo el país", async ({ page }) => {
    await irA(page, "/solicitar?modo=escribir");
    const departamentos = page.getByLabel(/^Departamento/);
    await expect(departamentos.locator("option")).toHaveCount(34);
  });
});
