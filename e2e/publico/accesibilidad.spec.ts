import { test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { esperarMapaEstable, irA } from "../support/navegacion";
import { RUTA_SEGUIMIENTO_DEMO, VISTA_ESCRITORIO, VISTA_MOVIL } from "../support/matriz";

/**
 * axe (WCAG 2.2 AA) sobre las superficies públicas clave, en móvil y en escritorio: el contraste
 * y el tamaño de los objetivos cambian con el ancho. Falla con serious/critical.
 */
const RUTAS = ["/", "/solicitar", "/mapa", RUTA_SEGUIMIENTO_DEMO, "/demo", "/confianza", "/ingresar"];

for (const vista of [VISTA_MOVIL, VISTA_ESCRITORIO]) {
  test.describe(`axe ${vista.nombre}`, () => {
    test.use({ viewport: { width: vista.ancho, height: vista.alto } });

    for (const ruta of RUTAS) {
      test(ruta, async ({ page }, info) => {
        await irA(page, ruta);
        if (ruta === "/mapa") await esperarMapaEstable(page);
        await expectAccesible(page, info);
      });
    }
  });
}

test.describe("axe en estados que cambian el DOM", () => {
  test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

  test("/solicitar con errores de validación visibles", async ({ page }, info) => {
    await irA(page, "/solicitar");
    await page.getByRole("button", { name: "Enviar con datos ficticios" }).click();
    await page.locator("#texto-error").waitFor();
    await expectAccesible(page, info);
  });

  test("/solicitar con el desplegable de municipios abierto", async ({ page }, info) => {
    await irA(page, "/solicitar");
    await page.getByRole("combobox", { name: /Municipio/ }).fill("Perei");
    await page.getByRole("listbox", { name: "Municipios sugeridos" }).waitFor();
    await expectAccesible(page, info);
  });
});
