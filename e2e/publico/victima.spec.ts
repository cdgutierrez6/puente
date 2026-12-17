import { expect, test } from "../support/fixtures";
import { expectBannerDemo, expect123Visible } from "../support/invariantes";
import { irA } from "../support/navegacion";
import { RUTA_SEGUIMIENTO_DEMO, VISTA_MOVIL } from "../support/matriz";
import { expectSinTelefonos, registrarRespuestas } from "../support/telefonos";

/**
 * Recorrido de la víctima en el celular: pedir ayuda → confirmación → seguimiento.
 * Se hace con el teclado y los controles reales (no con atajos a la API): es lo que valida que
 * el formulario sea usable bajo estrés (foco al primer error, combobox con flechas, borrador).
 */
test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

async function elegirMunicipio(page: import("@playwright/test").Page, consulta: string, opcion: string) {
  const combo = page.getByRole("combobox", { name: /Municipio/ });
  await combo.fill(consulta);
  await expect(page.getByRole("listbox", { name: "Municipios sugeridos" })).toBeVisible();
  // Por teclado: lo que haría quien no puede puntear con precisión.
  await combo.press("ArrowDown");
  await expect(page.getByRole("option", { name: new RegExp(opcion) }).first()).toBeVisible();
  await combo.press("Enter");
  await expect(combo).toHaveValue(new RegExp(opcion));
}

test("probar la demo: no se envía nada, se explica que no se guardó y el seguimiento de ejemplo abre", async ({ page }) => {
  const red = registrarRespuestas(page);
  // Invariante 1 (R3.0): en demo la pantalla NO llama a la API; ningún POST a /api/solicitudes.
  const envios: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/solicitudes") && r.method() === "POST") envios.push(r.url());
  });

  await irA(page, "/solicitar");
  await expectBannerDemo(page);
  await expect123Visible(page);

  // En demo el formulario NO pide nombre, teléfono ni ubicación: no puede haber nada que filtrar.
  await expect(page.getByLabel(/Teléfono/)).toHaveCount(0);
  await expect(page.getByLabel(/Nombre/)).toHaveCount(0);
  await expect(page.getByRole("note")).toContainText("no ingreses datos reales");

  await page.getByRole("button", { name: "Agua" }).click();
  await page.getByRole("button", { name: "Comida" }).click();
  await expect(page.locator("#texto")).toHaveValue(/Necesitamos agua\.[\s\S]*Necesitamos comida\./);

  await elegirMunicipio(page, "Perei", "Pereira");
  await page.getByRole("checkbox", { name: /Entiendo que es una demostración/ }).check();
  await page.getByRole("button", { name: "Probar la demo" }).click();

  // Pantalla final de demo: título enfocado (lector de pantalla), dice que no se guardó nada.
  const titulo = page.getByRole("heading", { level: 1, name: "Así se vería tu solicitud" });
  await expect(titulo).toBeVisible();
  await expect(titulo).toBeFocused();
  await expect(page.getByText("No se guardó nada")).toBeVisible();
  await expect(page.getByText("Nadie irá a ayudarte")).toBeVisible();
  expect(envios).toEqual([]);

  // El seguimiento de ejemplo (sembrado) sigue siendo navegable: estado, 123 y aviso de demo presentes.
  await page.goto(RUTA_SEGUIMIENTO_DEMO);
  await expect(page.getByRole("heading", { level: 1, name: "Seguimiento de tu caso" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Estado de tu caso" })).toBeVisible();
  await expectBannerDemo(page);
  await expect123Visible(page);

  await expectSinTelefonos(page, red);
});

test("enviar vacío marca los errores y lleva el foco al primero", async ({ page }) => {
  await irA(page, "/solicitar");
  await page.getByRole("button", { name: "Probar la demo" }).click();

  const texto = page.locator("#texto");
  await expect(texto).toHaveAttribute("aria-invalid", "true");
  await expect(texto).toBeFocused();
  await expect(page.locator("#texto-error")).toBeVisible();
  await expect(page.locator("#municipio-error")).toBeVisible();
});

test("escribir un teléfono en el mensaje en demo no sale del navegador: no hay envío", async ({ page }) => {
  const envios: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/solicitudes")) envios.push(r.method());
  });
  await irA(page, "/solicitar");
  await page.locator("#texto").fill("Necesitamos agua. Mi número es 310 555 1234");
  await elegirMunicipio(page, "Perei", "Pereira");
  await page.getByRole("checkbox", { name: /Entiendo que es una demostración/ }).check();
  await page.getByRole("button", { name: "Probar la demo" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Así se vería tu solicitud" })).toBeVisible();
  expect(envios).toEqual([]);
});

test("el borrador sobrevive a una recarga y se puede descartar", async ({ page }) => {
  await irA(page, "/solicitar");
  await page.locator("#texto").fill("Somos tres y no tenemos agua desde ayer");
  // El guardado es con espera (400 ms): se sondea el almacenamiento en vez de dormir a ciegas.
  await expect
    .poll(() => page.evaluate(() => Object.values(localStorage).some((v) => v.includes("no tenemos agua desde ayer"))))
    .toBe(true);

  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "Recuperamos lo que habías escrito." })).toBeVisible();
  await expect(page.locator("#texto")).toHaveValue("Somos tres y no tenemos agua desde ayer");

  await page.getByRole("button", { name: "Empezar de nuevo" }).click();
  await expect(page.locator("#texto")).toHaveValue("");
  await expect(page.locator("#texto")).toBeFocused();
});

test("un enlace de seguimiento inválido no revela nada y mantiene el 123", async ({ page }) => {
  await page.goto("/seguimiento/token-que-no-existe-0000000000000000");
  await expect(page.getByRole("heading", { name: "Enlace inválido o vencido" })).toBeVisible();
  await expect123Visible(page);
});
