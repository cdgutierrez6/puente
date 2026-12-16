import { expect, test } from "../support/fixtures";
import { irA } from "../support/navegacion";
import { ATRIBUTO_UI, SELECTOR_UI_V2 } from "../support/ui-version";

/**
 * Proyecto `v2` (PUENTE_E2E_V2=1): servidor propio con PUENTE_UI=v2. Humo mínimo: el servidor
 * v2 arranca, sirve la app y la salida de emergencia del sitio sigue ahí. Lo que cambie en v2
 * lo cubren los specs de cada tarea de rediseño, que solo agregan archivos en esta carpeta.
 */
test("el servidor v2 arranca y sirve la portada con la línea de emergencia a la vista", async ({ page }) => {
  await irA(page, "/");
  await expect(page.getByRole("link", { name: /123/ }).first()).toBeVisible();
});

// Se activa cuando T1.3 (shell v2) marque el documento con el atributo. Mientras tanto no hay
// forma de OBSERVAR la bandera desde el navegador, y fingirlo sería un test que no puede fallar.
test.fixme(`con PUENTE_UI=v2 el documento se marca con ${ATRIBUTO_UI}="v2"`, async ({ page }) => {
  await irA(page, "/");
  await expect(page.locator(SELECTOR_UI_V2)).toHaveCount(1);
});
