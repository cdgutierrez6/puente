import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { irA } from "../support/navegacion";
import { CLAVE_SEGUIMIENTO } from "../../src/lib/almacen-seguimiento";

/**
 * Shell v2 (T1.3). Corre solo en el proyecto `v2` (servidor con PUENTE_UI=v2).
 * Cubre: el 123 y "Saltar al contenido" siempre presentes, la navegación por menú con teclado,
 * la barra inferior móvil, la Apariencia (cookie) y axe sin violaciones serias.
 */
const RUTAS = ["/", "/solicitar", "/mapa", "/recursos"];

for (const ruta of RUTAS) {
  test(`${ruta}: el 123 se ve y "Saltar al contenido" es lo primero que enfoca el teclado`, async ({ page }, info) => {
    await irA(page, ruta);
    await expect(page.getByRole("region", { name: "Aviso de seguridad" }).getByRole("link", { name: /123/ })).toBeVisible();
    await page.keyboard.press("Tab");
    const saltar = page.getByRole("link", { name: "Saltar al contenido" });
    await expect(saltar).toBeFocused();
    await expect(saltar).toBeVisible();
    await expectAccesible(page, info);
  });
}

test("el menú abre y cierra con teclado y lleva a una página (el foco vuelve al botón con Escape)", async ({ page }) => {
  await irA(page, "/");
  const menu = page.getByText("Menú", { exact: true });
  await menu.focus();
  await page.keyboard.press("Enter");
  const nav = page.getByRole("navigation", { name: "Menú de Puente" });
  await expect(nav).toBeVisible();
  for (const titulo of ["Necesito ayuda", "Quiero ayudar", "Soy una organización", "Probar o apoyar Puente"]) {
    await expect(nav.getByRole("heading", { name: titulo })).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(menu).toBeFocused();

  await page.keyboard.press("Enter");
  await nav.getByRole("link", { name: "Mapa de zonas" }).click();
  await expect(page).toHaveURL(/\/mapa$/);
  await expect(page.getByRole("navigation", { name: "Menú de Puente" })).toBeHidden();
});

// El panel cuelga del botón en escritorio; antes se pegaba al borde de la ventana (a 1920 px, a 400 px del botón).
for (const ancho of [320, 768, 1280, 1920]) {
  test(`menú abierto a ${ancho} px: el panel queda donde debe, cabe en alto y sin desborde lateral`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await irA(page, "/");
    const menu = page.getByText("Menú", { exact: true });
    await menu.click();
    const panel = await page.getByRole("navigation", { name: "Menú de Puente" }).locator("..").boundingBox();
    const boton = await menu.boundingBox();
    if (ancho < 768) {
      expect(panel!.width).toBeCloseTo(await page.evaluate(() => document.documentElement.clientWidth), 0);
    } else {
      expect(Math.abs(panel!.x + panel!.width - (boton!.x + boton!.width))).toBeLessThanOrEqual(1);
      expect(panel!.x).toBeGreaterThanOrEqual(0);
    }
    // El alto se mide al abrir (evento `toggle`, asíncrono): se espera a que el panel quede dentro.
    await expect
      .poll(async () => {
        const caja = await page.getByRole("navigation", { name: "Menú de Puente" }).locator("..").boundingBox();
        return caja!.y + caja!.height;
      })
      .toBeLessThanOrEqual(800);
    await expectSinScrollHorizontal(page);
  });
}

// El aviso de simulacro llega por streaming y puede aparecer con el menú ya abierto.
test("menú abierto: si una banda llega tarde, el panel se vuelve a medir y sigue cabiendo", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await irA(page, "/");
  await page.getByText("Menú", { exact: true }).click();
  const nav = page.getByRole("navigation", { name: "Menú de Puente" });
  await expect(page.locator("details", { has: nav })).toHaveAttribute("style", /--menu-arriba/);
  await page.evaluate(() => {
    const banda = document.createElement("div");
    banda.style.cssText = "height:60px;flex:none";
    document.querySelector("header")!.before(banda);
  });
  await expect
    .poll(async () => {
      const caja = await nav.locator("..").boundingBox();
      return caja!.y + caja!.height;
    })
    .toBeLessThanOrEqual(800);
});

// En escritorio no debe haber opciones escondidas tras un desplazamiento que nada anuncia.
for (const [ancho, alto] of [[1280, 800], [1366, 768]] as const) {
  test(`menú abierto a ${ancho}x${alto}: se ve entero, sin desplazar el panel`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await irA(page, "/");
    await page.getByText("Menú", { exact: true }).click();
    const nav = page.getByRole("navigation", { name: "Menú de Puente" });
    // Sin --menu-arriba (evento `toggle`, asíncrono) rige un tope de reserva más holgado: se espera la medida.
    await expect(page.locator("details", { has: nav })).toHaveAttribute("style", /--menu-arriba/);
    const medida = await nav.locator("..").evaluate((panel) => ({
      contenido: panel.scrollHeight,
      visible: panel.clientHeight,
      borde: panel.getBoundingClientRect().bottom,
    }));
    expect(medida.contenido).toBeLessThanOrEqual(medida.visible);
    expect(medida.borde).toBeLessThanOrEqual(alto);
  });
}

test("Apariencia: elegir Oscuro persiste en cookie y se pinta desde el servidor", async ({ page, context }) => {
  await irA(page, "/");
  await page.getByText("Menú", { exact: true }).click();
  await page.getByRole("button", { name: /^Oscuro/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "oscuro");
  expect((await context.cookies()).some((c) => c.name === "puente_apariencia" && c.value === "oscuro")).toBe(true);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "oscuro");
});

test.describe("móvil", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("barra inferior en rutas de persona afectada, con Llamar al 123; no en la portada", async ({ page }, info) => {
    await irA(page, "/solicitar");
    const barra = page.getByRole("navigation", { name: "Acciones rápidas" });
    await expect(barra).toBeVisible();
    await expect(barra.getByRole("link", { name: "Llamar al 123" })).toHaveAttribute("href", "tel:123");
    await expect(barra.getByRole("link", { name: "Mapa" })).toBeVisible();
    await expect(barra.getByRole("link", { name: "Mi caso" })).toHaveCount(0);
    await expectAccesible(page, info);

    await irA(page, "/");
    await expect(page.getByRole("navigation", { name: "Acciones rápidas" })).toHaveCount(0);
  });

  test("Mi caso aparece solo si hay un seguimiento guardado, y solo en /solicitar y /seguimiento (no en /mapa)", async ({ page }) => {
    // La clave sale de la fuente única: un literal aquí se desviaría en silencio si cambia.
    await page.addInitScript((clave) => localStorage.setItem(clave, "token-de-prueba"), CLAVE_SEGUIMIENTO);
    const barra = page.getByRole("navigation", { name: "Acciones rápidas" });
    await irA(page, "/solicitar");
    await expect(barra.getByRole("link", { name: "Mi caso" })).toHaveAttribute("href", "/seguimiento/token-de-prueba");

    // El token es la credencial del caso: en /mapa no debe quedar en el DOM (ver PREFIJOS_MI_CASO).
    await irA(page, "/mapa");
    await expect(barra).toBeVisible();
    await expect(barra.getByRole("link", { name: "Mi caso" })).toHaveCount(0);
  });
});
