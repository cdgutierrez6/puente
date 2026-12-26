import { expect, test } from "../support/fixtures";
import { esperarMapaEstable, irA } from "../support/navegacion";
import { VISTA_ESCRITORIO, VISTA_MOVIL } from "../support/matriz";

/**
 * Los controles de /mapa no pueden empujar los datos fuera de la primera pantalla: ya pasó con los
 * filtros desplegados (a 390x844 se veían ~130 px de mapa y ninguna fila de la lista).
 */
const ALTO_MINIMO_VISIBLE = 250;

for (const [nombre, vista] of [["celular", VISTA_MOVIL], ["escritorio", VISTA_ESCRITORIO]] as const) {
  test.describe(nombre, () => {
    test.use({ viewport: { width: vista.ancho, height: vista.alto } });

    test("el mapa asoma en la primera pantalla y la lista enseña su primera fila sin bajar", async ({ page }) => {
      /** Borde inferior útil: la barra inferior fija tapa el final de la ventana. */
      const fondoUtil = async () => {
        const barra = page.getByRole("link", { name: "Llamar" }).last();
        const caja = (await barra.isVisible()) ? await barra.boundingBox() : null;
        return caja ? caja.y : vista.alto;
      };

      await irA(page, "/mapa");
      await esperarMapaEstable(page);
      const mapa = (await page.getByRole("region", { name: /^Mapa de zonas/ }).boundingBox())!;
      expect((await fondoUtil()) - mapa.y).toBeGreaterThanOrEqual(ALTO_MINIMO_VISIBLE);

      await page.getByRole("button", { name: "Lista" }).click();
      const fila = (await page.getByRole("region", { name: "Tabla de zonas, desplazable" }).locator("tbody tr").first().boundingBox())!;
      expect(fila.y + fila.height).toBeLessThanOrEqual(await fondoUtil());

      // Los filtros siguen ahí, a un toque.
      await page.getByText("Filtrar zonas", { exact: true }).click();
      await expect(page.getByRole("searchbox", { name: "Buscar municipio" })).toBeVisible();
    });
  });
}
