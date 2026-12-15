import { expect, test } from "../support/fixtures";
import { irA } from "../support/navegacion";
import { VISTA_ESCRITORIO } from "../support/matriz";

/**
 * Recorrido guiado de 60 s de la home y de /demo (5 pasos, "Saltar", enlace profundo). Se prueba
 * como lo usa un visitante: avanzando con el teclado/botones y entrando de verdad al panel.
 */
test.use({ viewport: { width: VISTA_ESCRITORIO.ancho, height: VISTA_ESCRITORIO.alto } });

const TITULOS_DE_PASOS = [
  "Pide ayuda",
  "Mira el mapa",
  "Entra como coordinador de ejemplo",
  "Tomar caso y abre el hilo",
  "Míralo como quien pidió ayuda",
];

test("los 5 pasos avanzan en orden y el progreso es accesible", async ({ page }) => {
  await irA(page, "/demo");
  const progreso = page.getByRole("progressbar", { name: "Progreso del recorrido" });

  for (const [i, titulo] of TITULOS_DE_PASOS.entries()) {
    await expect(page.getByRole("heading", { level: 3, name: titulo })).toBeVisible();
    await expect(progreso).toHaveAttribute("aria-valuenow", String(i + 1));
    await expect(progreso).toHaveAttribute("aria-valuetext", `Paso ${i + 1} de 5`);
    if (i < TITULOS_DE_PASOS.length - 1) await page.getByRole("button", { name: "Siguiente" }).click();
  }
  // En el último paso no hay a dónde avanzar.
  await expect(page.getByRole("button", { name: "Siguiente" })).toBeDisabled();
});

test("el enlace profundo abre el paso pedido", async ({ page }) => {
  await page.goto("/demo#paso-4");
  await expect(page.getByRole("heading", { level: 3, name: "Tomar caso y abre el hilo" })).toBeVisible();
});

test("Saltar oculta el recorrido y Volver al recorrido lo devuelve", async ({ page }) => {
  await irA(page, "/demo");
  await page.getByRole("button", { name: "Saltar" }).click();
  await expect(page.getByText("Saltaste el recorrido de 60 segundos.")).toBeVisible();
  await page.getByRole("button", { name: "Volver al recorrido" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Recorre Puente en 60 segundos" })).toBeVisible();
});

test("el paso 3 entra al panel como coordinador de ejemplo sin pedir credenciales", async ({ page }) => {
  await page.goto("/demo#paso-3");
  // Ningún campo de contraseña: la credencial no pasa por el cliente.
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Entrar como coordinador de ejemplo" }).click();
  await page.waitForURL("**/panel", { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1, name: /Coordinación/ })).toBeVisible();
});
