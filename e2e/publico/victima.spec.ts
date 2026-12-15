import { expect, test } from "../support/fixtures";
import { expectBannerDemo, expect123Visible } from "../support/invariantes";
import { irA } from "../support/navegacion";
import { VISTA_MOVIL } from "../support/matriz";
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

test("pedir ayuda, recibir confirmación y abrir el seguimiento", async ({ page }) => {
  const red = registrarRespuestas(page);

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

  const envio = page.waitForResponse((r) => r.url().endsWith("/api/solicitudes") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  const resp = await envio;
  expect(resp.status()).toBe(201);
  const { data } = (await resp.json()) as { data: { fuenteTriage: string; seguimientoToken: string } };
  expect(data.fuenteTriage).toBe("REGLAS");

  // Confirmación: título enfocado (lector de pantalla), aviso de demo y enlace privado.
  const titulo = page.getByRole("heading", { level: 1, name: /Recibimos tu solicitud/ });
  await expect(titulo).toBeVisible();
  await expect(titulo).toBeFocused();
  await expect(page.getByText("tu caso es de ejemplo, nadie irá a ayudarte")).toBeVisible();

  await page.getByRole("link", { name: "Abrir mi seguimiento" }).click();
  await expect(page).toHaveURL(new RegExp(`/seguimiento/${data.seguimientoToken}$`));

  // Seguimiento de la víctima: estado, ninguna conversación todavía, 123 y aviso de demo presentes.
  await expect(page.getByRole("heading", { level: 1, name: "Seguimiento de tu caso" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Estado de tu caso" })).toContainText("Recibido");
  await expect(page.getByText("Todavía ninguna organización ha abierto una conversación contigo")).toBeVisible();
  await expectBannerDemo(page);
  await expect123Visible(page);

  await expectSinTelefonos(page, red);
});

test("enviar vacío marca los errores y lleva el foco al primero", async ({ page }) => {
  await irA(page, "/solicitar");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();

  const texto = page.locator("#texto");
  await expect(texto).toHaveAttribute("aria-invalid", "true");
  await expect(texto).toBeFocused();
  await expect(page.locator("#texto-error")).toBeVisible();
  await expect(page.locator("#municipio-error")).toBeVisible();
});

test("escribir un teléfono en el mensaje lo rechaza y no lo repite", async ({ page, vigilante }) => {
  vigilante.permitirConsola(/422/); // el rechazo ES el comportamiento bajo prueba
  await irA(page, "/solicitar");
  await page.locator("#texto").fill("Necesitamos agua. Mi número es 310 555 1234");
  await elegirMunicipio(page, "Perei", "Pereira");
  await page.getByRole("checkbox", { name: /Entiendo que es una demostración/ }).check();

  const envio = page.waitForResponse((r) => r.url().endsWith("/api/solicitudes") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  expect((await envio).status()).toBe(422);

  // Se queda en el formulario, con el aviso, y lo escrito sigue ahí para corregirlo.
  await expect(page.getByRole("alert").filter({ hasText: /demostración|datos personales/i }).first()).toBeVisible();
  await expect(page.locator("#texto")).toHaveValue(/310 555 1234/);
  await expect(page).toHaveURL(/\/solicitar$/);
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
