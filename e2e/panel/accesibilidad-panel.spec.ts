import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { VISTA_ESCRITORIO, VISTA_MOVIL } from "../support/matriz";

/** axe (WCAG 2.2 AA) del panel, en móvil y escritorio, incluidos el menú de acciones y el diálogo. */
const RUTAS_PANEL = ["/panel", "/panel/tablero", "/panel/zonas"];

for (const vista of [VISTA_MOVIL, VISTA_ESCRITORIO]) {
  test.describe(`axe panel ${vista.nombre}`, () => {
    test.use({ viewport: { width: vista.ancho, height: vista.alto } });

    for (const ruta of RUTAS_PANEL) {
      test(ruta, async ({ page }, info) => {
        await page.goto(ruta);
        await page.locator("main").first().waitFor();
        await expectAccesible(page, info);
      });
    }
  });
}

test.describe("axe del panel en estados que cambian el DOM", () => {
  test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

  test("con el menú de navegación abierto", async ({ page }, info) => {
    await page.goto("/panel");
    const menu = page.getByRole("button", { name: "Menú" });
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expectAccesible(page, info);
  });

  test("con «Más acciones» abierto", async ({ page }, info) => {
    await page.goto("/panel");
    await page.locator("summary", { hasText: "Más acciones" }).first().click();
    await expectAccesible(page, info);
  });

  test("con el diálogo de confirmación abierto", async ({ page }, info) => {
    await page.goto("/panel");
    // «Reiniciar demo» pide confirmación; solo se ABRE el diálogo, nunca se confirma (borraría el demo).
    await page.getByRole("button", { name: "Reiniciar datos ficticios" }).click();
    const dialogo = page.getByRole("dialog", { name: "¿Reiniciar los datos ficticios?" });
    await expect(dialogo).toBeVisible();
    await expectAccesible(page, info);
    await dialogo.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialogo).toBeHidden();
  });
});
