import { expect, test } from "../support/fixtures";
import { irA } from "../support/navegacion";
import { VISTA_MOVIL } from "../support/matriz";

/**
 * Navegación por teclado de las superficies públicas (WCAG 2.4.1) y limpieza de errores del
 * formulario al corregir. Sin red ni BD más allá de renderizar las páginas.
 */
test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

test("'Saltar al contenido' se muestra al enfocarlo y lleva el foco al <main>", async ({ page }) => {
  await irA(page, "/recursos");
  const saltar = page.getByRole("link", { name: "Saltar al contenido" });
  await saltar.focus();
  await expect(saltar).toBeVisible();
  await saltar.press("Enter");
  await expect(page).toHaveURL(/#contenido$/);
  await expect(page.locator("main#contenido")).toBeVisible();
});

test("la cabecera lleva a Inicio desde una página interna", async ({ page }) => {
  await irA(page, "/mapa");
  await page.getByRole("banner").getByRole("link", { name: /ir al inicio/ }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("pedir ayuda: el error de un campo desaparece al corregirlo y los demás se conservan", async ({ page }) => {
  await irA(page, "/solicitar");
  await page.getByRole("button", { name: "Enviar con datos ficticios" }).click();
  const errorTexto = page.locator("#texto-error");
  const errorMunicipio = page.locator("#municipio-error");
  await expect(errorTexto).toBeVisible();
  await expect(errorMunicipio).toBeVisible();

  await page.getByRole("textbox", { name: /¿Qué necesitas\?/ }).fill("Necesitamos agua potable");
  await expect(errorTexto).toHaveCount(0);
  await expect(page.locator("#texto")).not.toHaveAttribute("aria-invalid", "true");
  // El municipio sigue sin elegirse: su error NO debe desaparecer por haber editado otro campo.
  await expect(errorMunicipio).toBeVisible();
});
