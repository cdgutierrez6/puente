import { expect, test } from "../support/fixtures";
import { irA } from "../support/navegacion";

/**
 * Invariante Do-No-Harm en la interfaz ACTUAL (v1, la que hoy está en producción): fuera de
 * Colombia el 123 no es el número local. La banda de seguridad es lo primero que se ve, así que
 * tiene que seguir al país que la persona dijo (`/sos?pais=XX`), igual que la página y la barra v2.
 * La versión v2 de este mismo invariante vive en e2e/v2/sos.spec.ts.
 */
test("fuera de Colombia la banda de seguridad ofrece 112/911 y ningún enlace ofrece el 123", async ({ page }) => {
  await irA(page, "/sos?pais=ZZ");
  const enlaces = await page.locator('a[href^="tel:"]').evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
  expect(enlaces.length).toBeGreaterThan(0);
  expect(enlaces, "el 123 no es el número local fuera de Colombia").not.toContain("tel:123");
  const banda = page.getByRole("region", { name: "Aviso de seguridad" }).getByRole("link").first();
  await expect(banda).toHaveAttribute("href", /^tel:(112|911)$/);
});

test("en Colombia la banda sigue ofreciendo el 123 (el país por defecto no cambió)", async ({ page }) => {
  await irA(page, "/");
  const banda = page.getByRole("region", { name: "Aviso de seguridad" }).getByRole("link").first();
  await expect(banda).toHaveAttribute("href", "tel:123");
  await expect(banda).toHaveText("Llama al 123");
});
