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
        // Defecto conocido de B4, reproducible en móvil y escritorio una vez el mapa deja de moverse:
        // el botón del marcador nº 4 incumple WCAG 2.5.8 (target-size: objetivo < 24 px sin espacio
        // libre, por solaparse con el de una zona vecina). Candado: al corregirlo (agrupar o
        // separar marcadores) este test "pasará" y `test.fail` obligará a quitar la marca.
        test.fail(ruta === "/mapa", "target-size de marcadores solapados en /mapa (followup de B4).");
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
    await page.getByRole("button", { name: "Enviar solicitud" }).click();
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
