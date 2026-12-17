import { test } from "../support/fixtures";
import { expectBannerDemo, expectSinScrollHorizontal } from "../support/invariantes";
import { irA } from "../support/navegacion";
import { MATRIZ, RUTAS_PUBLICAS, RUTA_SEGUIMIENTO_DEMO } from "../support/matriz";

/**
 * Matriz responsive 320→1920 (vertical y horizontal) sobre las rutas públicas. Es el test
 * permanente de la regla "responsive obligatorio": una regresión de layout rompe CI, no el
 * celular de una víctima. El aviso de demo se comprueba también aquí porque es lo que más
 * espacio vertical roba en 320 px y donde un cambio de CSS suele romper primero.
 */
const RUTAS = [...RUTAS_PUBLICAS, RUTA_SEGUIMIENTO_DEMO];

for (const vista of MATRIZ) {
  test.describe(`responsive ${vista.nombre}`, () => {
    test.use({ viewport: { width: vista.ancho, height: vista.alto } });

    for (const ruta of RUTAS) {
      test(`${ruta} sin scroll horizontal y con aviso de demo`, async ({ page }) => {
        await irA(page, ruta);
        await expectBannerDemo(page);
        await expectSinScrollHorizontal(page);
      });
    }
  });
}
