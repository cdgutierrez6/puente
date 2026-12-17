import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { irA } from "../support/navegacion";
import { CLAVES_DEL_CASO, CLAVE_SEGUIMIENTO, CLAVE_ULTIMO_CASO } from "../../src/lib/almacen-seguimiento";

/**
 * Borrar el caso guardado también desde escritorio (cabecera v2). Antes solo existía en la barra
 * inferior móvil: en un computador compartido no había forma de quitar el caso recordado.
 *
 * Qué defiende, en un navegador real (un test de marcado no ve foco, diálogo ni almacenamiento):
 *  - con un caso guardado, "Borrar mi caso" está en la cabecera, mide >= 44 px y se opera solo con teclado;
 *  - Escape cancela sin borrar y devuelve el foco al botón; "Cancelar" es el foco inicial (opción segura);
 *  - confirmar quita AMBAS claves de localStorage y nada más, y el foco no se pierde en el <body>;
 *  - en móvil el control de escritorio no se ve (la barra inferior tiene el suyo) y ese borra IGUAL;
 *  - misma regla de ruta que "Mi caso": en /mapa no se ofrece.
 *
 * Corre en `v2` y en `v2-pixel-7`; los casos de escritorio fijan su propio viewport.
 */
const TACTIL_MINIMO_PX = 44;

/** Deja un caso guardado como lo haría /solicitar y avisa a esta pestaña (el evento `storage` solo llega a las otras). */
async function guardarCaso(page: Page) {
  await page.evaluate(
    ([seguimiento, ultimo]) => {
      localStorage.setItem(seguimiento, "token-de-prueba");
      localStorage.setItem(ultimo, "caso-de-prueba");
      localStorage.setItem("puente:otra-clave", "se-queda");
      window.dispatchEvent(new Event("storage"));
    },
    [CLAVE_SEGUIMIENTO, CLAVE_ULTIMO_CASO],
  );
}

const clavesGuardadas = (page: Page) =>
  page.evaluate((claves) => claves.filter((c) => localStorage.getItem(c) !== null), [...CLAVES_DEL_CASO, "puente:otra-clave"]);

test.describe("escritorio (1280x800)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("Escape cancela sin borrar y devuelve el foco al botón; Cancelar es el foco inicial", async ({ page }) => {
    await irA(page, "/solicitar");
    await guardarCaso(page);
    const boton = page.getByRole("button", { name: "Borrar mi caso" });
    await expect(boton).toBeVisible();
    expect((await boton.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TACTIL_MINIMO_PX - 0.5);

    await boton.focus();
    await page.keyboard.press("Enter");
    const dialogo = page.getByRole("dialog", { name: "¿Borrar tu caso de este equipo?" });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByText(/El caso en Puente no se borra/)).toBeVisible();
    await expect(dialogo.getByRole("button", { name: "Cancelar" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialogo).toBeHidden();
    await expect(boton).toBeFocused();
    expect(await clavesGuardadas(page)).toEqual([CLAVE_ULTIMO_CASO, CLAVE_SEGUIMIENTO, "puente:otra-clave"]);
  });

  test("confirmar con teclado borra las dos claves (y solo ellas) y deja el foco en el contenido", async ({ page }, info) => {
    await irA(page, "/solicitar");
    await guardarCaso(page);
    await page.getByRole("button", { name: "Borrar mi caso" }).focus();
    await page.keyboard.press("Enter");
    const dialogo = page.getByRole("dialog");
    await expect(dialogo.getByRole("button", { name: "Cancelar" })).toBeFocused();

    await page.keyboard.press("Tab");
    const confirmar = dialogo.getByRole("button", { name: "Sí, borrar de este equipo" });
    await expect(confirmar).toBeFocused();
    expect((await confirmar.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TACTIL_MINIMO_PX - 0.5);
    await page.keyboard.press("Enter");

    // Lo que importa: el almacenamiento de verdad, no solo que algo desapareciera de la pantalla.
    expect(await clavesGuardadas(page)).toEqual(["puente:otra-clave"]);
    await expect(dialogo.getByRole("status")).toContainText("Se borró el caso guardado en este equipo");
    const cerrar = dialogo.getByRole("button", { name: "Cerrar" });
    await expect(cerrar).toBeFocused();
    await expectAccesible(page, info);

    await page.keyboard.press("Enter");
    await expect(dialogo).toBeHidden();
    await expect(page.getByRole("button", { name: "Borrar mi caso" })).toHaveCount(0);
    await expect(page.locator("#contenido")).toBeFocused();
  });

  test("sin caso guardado no se ofrece, y en /mapa tampoco (misma regla de ruta que 'Mi caso')", async ({ page }) => {
    await irA(page, "/solicitar");
    await expect(page.getByRole("button", { name: "Borrar mi caso" })).toHaveCount(0);
    await guardarCaso(page);
    await expect(page.getByRole("button", { name: "Borrar mi caso" })).toBeVisible();

    await irA(page, "/mapa");
    await expect(page.getByRole("button", { name: "Borrar mi caso" })).toHaveCount(0);
  });
});

test.describe("celular (412x915)", () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test("el control de escritorio no se ve y la barra inferior borra las MISMAS claves", async ({ page }) => {
    await irA(page, "/solicitar");
    await guardarCaso(page);
    await expect(page.getByRole("button", { name: "Borrar mi caso" })).toBeHidden();

    await page.getByRole("button", { name: "Borrar este caso de este teléfono" }).click();
    await page.getByRole("button", { name: "Sí, borrar de este teléfono" }).click();
    expect(await clavesGuardadas(page)).toEqual(["puente:otra-clave"]);
    await expect(page.getByRole("button", { name: "Borrar este caso de este teléfono" })).toHaveCount(0);
  });
});
