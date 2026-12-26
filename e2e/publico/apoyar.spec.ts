import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { irA } from "../support/navegacion";
import { URL_SPONSORS } from "../../src/content/enlaces-proyecto";

/**
 * /apoyar en la pantalla más angosta que se soporta: el apoyo se ve sin desplegar nada, la página
 * no desborda ni plegada ni abierta, y axe no encuentra violaciones serias en ninguno de los dos.
 */
test.use({ viewport: { width: 320, height: 640 } });

test("GitHub Sponsors visible, sin scroll horizontal a 320 px y accesible", async ({ page }, info) => {
  await irA(page, "/apoyar");
  const sponsors = page.locator(`main a[href^="${URL_SPONSORS}"]`);
  await expect(sponsors.first()).toBeVisible();
  for (const monto of ["3 USD", "10 USD", "25 USD"]) await expect(sponsors.filter({ hasText: monto })).toBeVisible();
  await expectSinScrollHorizontal(page);
  await expectAccesible(page, info);

  // Con todo desplegado: el libro, los costos y las fuentes con sus URL largas.
  await page.locator("main details").evaluateAll((els) => els.forEach((d) => ((d as HTMLDetailsElement).open = true)));
  await expectSinScrollHorizontal(page);
  await expectAccesible(page, info);
});
