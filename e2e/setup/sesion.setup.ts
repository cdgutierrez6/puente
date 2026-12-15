import { expect, test as setup } from "@playwright/test";
import { ARCHIVO_SESION } from "../support/sesion";

/**
 * Entra como coordinador de ejemplo con el botón que ve un visitante (no con credenciales): es la
 * única ruta de entrada del recorrido demo y así queda probada de punta a punta. La contraseña
 * (DEMO_COORD_PASSWORD) nunca pasa por el navegador: la resuelve la server action.
 */
setup("entrar como coordinador de ejemplo", async ({ page }) => {
  await page.goto("/ingresar");
  await page.getByRole("button", { name: "Entrar como coordinador de ejemplo" }).click();
  await page.waitForURL("**/panel", { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1, name: /Coordinación/ })).toBeVisible();
  await page.context().storageState({ path: ARCHIVO_SESION });
});
