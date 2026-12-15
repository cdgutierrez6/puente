import { test } from "../support/fixtures";
import { expectBannerDemo, expectSinScrollHorizontal } from "../support/invariantes";
import { MATRIZ } from "../support/matriz";

/**
 * Matriz responsive del panel (con la sesión del coordinador de ejemplo). El panel es denso
 * (tarjetas, filtros, tablas) y es donde más fácil se desborda un layout en 320 px.
 */
/**
 * Defecto conocido de B6 (PanelNav): entre 768 y 1023 px la navegación horizontal (`md:flex`) mide
 * más que la ventana en /panel (936 px a 844 de ancho). Candado: cuando se corrija, estos casos
 * "pasarán" y `test.fail` obligará a quitar la marca.
 */
const ANCHO_CON_NAV_DESBORDADA = (ancho: number) => ancho >= 768 && ancho < 1024;

const RUTAS_PANEL = ["/panel", "/panel/tablero", "/panel/zonas", "/panel/sugerencias", "/panel/organizaciones"];

for (const vista of MATRIZ) {
  test.describe(`panel responsive ${vista.nombre}`, () => {
    test.use({ viewport: { width: vista.ancho, height: vista.alto } });

    for (const ruta of RUTAS_PANEL) {
      test(`${ruta} sin scroll horizontal`, async ({ page }) => {
        test.fail(
          ruta === "/panel" && ANCHO_CON_NAV_DESBORDADA(vista.ancho),
          "La nav del panel desborda entre 768 y 1023 px (followup de B6).",
        );
        await page.goto(ruta);
        await page.locator("main").first().waitFor();
        await expectBannerDemo(page);
        await expectSinScrollHorizontal(page);
      });
    }

    test("/panel con el menú «Más acciones» abierto sigue sin desbordar", async ({ page }) => {
      test.fail(ANCHO_CON_NAV_DESBORDADA(vista.ancho), "La nav del panel desborda entre 768 y 1023 px (followup de B6).");
      await page.goto("/panel");
      await page.locator("summary", { hasText: "Más acciones" }).first().click();
      await expectSinScrollHorizontal(page);
    });
  });
}
