import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { irA } from "../support/navegacion";

/**
 * Ronda 4 de UX: menú del celular sin página asomando, barra inferior en las pantallas de emergencia,
 * botón de la 404 en una línea y carga visible del seguimiento. Todo se MIDE en el navegador.
 */

const MOVILES = [
  { ancho: 320, alto: 568 },
  { ancho: 390, alto: 844 },
] as const;

const barraDe = (page: Page) => page.getByRole("navigation", { name: "Acciones rápidas" });

/** true si el toque en el centro del elemento le llega a él (nada fijo lo tapa). */
const recibeElToque = (elemento: Locator) =>
  elemento.evaluate((el) => {
    const c = el.getBoundingClientRect();
    const arriba = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2);
    return arriba !== null && (el === arriba || el.contains(arriba));
  });

for (const { ancho, alto } of MOVILES) {
  test.describe(`${ancho}x${alto}`, () => {
    test.use({ viewport: { width: ancho, height: alto } });

    for (const ruta of ["/", "/solicitar", "/sos"]) {
      test(`${ruta}: con el menú abierto no se ve ni se toca la página por debajo`, async ({ page }, info) => {
        await irA(page, ruta);
        const menu = page.getByText("Menú", { exact: true });
        const panel = page.getByRole("navigation", { name: "Menú de Puente" }).locator("..");
        await expect(async () => {
          if (!(await panel.isVisible())) await menu.click();
          await expect(page.locator("details", { has: panel })).toHaveAttribute("style", /--menu-abajo/, { timeout: 1_000 });
        }).toPass();

        // Cada punto desde donde empieza el panel hasta el borde inferior es del panel, de su fondo o de la barra.
        const intrusos = await page.evaluate(() => {
          const details = document.querySelector("details:has(> [data-fondo-menu])")!;
          const barra = document.querySelector('nav[aria-label="Acciones rápidas"]');
          const desde = details.querySelector("[data-fondo-menu] + *")!.getBoundingClientRect().top + 1;
          const fuera: string[] = [];
          for (let y = desde; y < innerHeight; y += 4) {
            const el = document.elementFromPoint(innerWidth / 2, y);
            if (el && !details.contains(el) && !barra?.contains(el)) fuera.push(`${Math.round(y)}:${el.tagName}`);
          }
          return fuera;
        });
        expect(intrusos, "la página asoma bajo el menú").toEqual([]);

        // Donde hay barra, el panel llega justo hasta ella (antes quedaba un hueco).
        if ((await barraDe(page).count()) > 0) {
          const [p, b] = await Promise.all([panel.boundingBox(), barraDe(page).boundingBox()]);
          // La barra se pinta encima (mismo nivel, después en el documento): un solape de 1-2 px no importa; un hueco sí.
          expect(b!.y - (p!.y + p!.height), "hueco entre el panel y la barra").toBeLessThanOrEqual(1);
        }

        // El último enlace de organizaciones se alcanza entero desplazando el panel.
        const registrar = panel.getByRole("link", { name: "Registrar mi organización" });
        await registrar.scrollIntoViewIfNeeded();
        expect(await recibeElToque(registrar), "«Registrar mi organización» queda tapado").toBe(true);
        await expectAccesible(page, info);
      });
    }

    test("al desplazar o girar con el menú abierto, la página sigue sin asomar", async ({ page }) => {
      await irA(page, "/solicitar");
      const panel = page.getByRole("navigation", { name: "Menú de Puente" }).locator("..");
      const details = page.locator("details", { has: panel });
      await page.getByText("Menú", { exact: true }).click();
      await expect(details).toHaveAttribute("style", /--menu-abajo/);

      // Puntos de la franja entre el panel y la barra inferior que NO son del menú ni de la barra.
      const intrusos = () =>
        page.evaluate(() => {
          const menu = document.querySelector("details:has(> [data-fondo-menu])")!;
          const barra = document.querySelector('nav[aria-label="Acciones rápidas"]');
          const desde = Math.max(0, menu.querySelector("[data-fondo-menu] + *")!.getBoundingClientRect().top + 1);
          const fuera: string[] = [];
          for (let y = desde; y < innerHeight; y += 4) {
            const el = document.elementFromPoint(innerWidth / 2, y);
            if (el && !menu.contains(el) && !barra?.contains(el)) fuera.push(`${Math.round(y)}:${el.tagName}`);
          }
          return fuera;
        });

      await page.evaluate(() => window.scrollTo(0, 150));
      await expect.poll(intrusos, { message: "asoma tras desplazar" }).toEqual([]);
      await page.setViewportSize({ width: alto, height: ancho });
      if (alto < 768) await expect.poll(intrusos, { message: "asoma tras girar" }).toEqual([]);

      // Si el panel sale entero de la pantalla, el menú se cierra en vez de dejarla en blanco.
      await page.setViewportSize({ width: ancho, height: alto });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect.poll(intrusos, { message: "asoma al final de la página" }).toEqual([]);
      // El panel crece al desplazar: para que salga entero hace falta una página más larga que él.
      await page.evaluate(() => {
        document.body.style.paddingBottom = "3000px";
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      await expect(panel).toBeHidden();
    });

    // La banda de simulacro llega por streaming: en CI se pintó DESPUÉS de desplazar y girar, y el aviso
    // fijo de demo terminó tapando el inicio del menú. Aquí se quita y se repone a propósito.
    test("en horizontal y con la banda tarde, el aviso fijo no tapa el inicio del menú", async ({ page }) => {
      await irA(page, "/solicitar");
      const banda = page.getByRole("status").filter({ hasText: "SIMULACRO" });
      await expect(banda).toBeVisible();
      const reponer = await banda.evaluateHandle((el) => {
        const { parentNode, nextSibling } = el;
        el.remove();
        return () => parentNode!.insertBefore(el, nextSibling);
      });
      const panel = page.getByRole("navigation", { name: "Menú de Puente" }).locator("..");
      await page.getByText("Menú", { exact: true }).click();
      await expect(page.locator("details", { has: panel })).toHaveAttribute("style", /--menu-abajo/);
      await page.evaluate(() => window.scrollTo(0, 150));
      await page.setViewportSize({ width: alto, height: ancho });
      if (alto >= 768) return; // girado queda en escritorio: el menú es un desplegable, sin fondo

      const pais = panel.getByRole("link", { name: /¿Estás en otro país/ });
      await expect.poll(() => recibeElToque(pais), { message: "antes de la banda" }).toBe(true);
      await reponer.evaluate((insertar) => insertar());
      await expect(banda).toBeVisible();
      await expect.poll(() => recibeElToque(pais), { message: "después de la banda" }).toBe(true);
    });

    test("tabular más allá del menú lo cierra (el foco no queda escondido detrás)", async ({ page }) => {
      await irA(page, "/solicitar");
      const panel = page.getByRole("navigation", { name: "Menú de Puente" });
      await page.getByText("Menú", { exact: true }).click();
      await expect(panel).toBeVisible();
      await page.getByRole("button", { name: /^Oscuro/ }).focus();
      await expect(async () => {
        await page.keyboard.press("Tab");
        await expect(panel).toBeHidden({ timeout: 100 });
      }).toPass();
    });

    for (const ruta of ["/sos", "/sos/atrapado", "/buscar-persona"]) {
      test(`${ruta}: hay barra inferior y no tapa el botón de llamar ni el final de la página`, async ({ page }) => {
        await irA(page, ruta);
        const barra = barraDe(page);
        await expect(barra).toBeVisible();
        await expect(barra.getByRole("link", { name: "Llamar al 123" })).toHaveAttribute("href", "tel:123");

        const llamar = page.getByRole("main").getByRole("link", { name: /^Llamar al 123/ }).first();
        expect(await recibeElToque(llamar), "el botón de llamar queda tapado al cargar").toBe(true);

        const version = page.getByRole("contentinfo").locator("p").last();
        await expect(async () => {
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          const [fin, b] = await Promise.all([version.boundingBox(), barra.boundingBox()]);
          expect(fin!.y + fin!.height, "la barra tapa el final del pie").toBeLessThanOrEqual(b!.y + 0.5);
        }).toPass();
        await expectSinScrollHorizontal(page);
      });
    }

    test("fuera de Colombia la barra de /buscar-persona llama al número del país, no al 123", async ({ page }) => {
      await irA(page, "/buscar-persona?pais=MX");
      await expect(barraDe(page).getByRole("link", { name: /^Llamar al 911/ })).toHaveAttribute("href", "tel:911");
      await expect(page.locator('a[href="tel:123"]')).toHaveCount(0);
    });
  });
}

for (const ancho of [320, 390, 1440]) {
  test(`404 a ${ancho} px: «Ir al inicio» cabe en una línea`, async ({ page, vigilante }) => {
    vigilante.permitirConsola(/status of 404/); // la propia página responde 404: es lo que se prueba
    await page.setViewportSize({ width: ancho, height: 800 });
    await page.goto("/esta-pagina-no-existe");
    const boton = page.getByRole("link", { name: "Ir al inicio", exact: true });
    const lineas = await boton.evaluate((el) => {
      const rango = document.createRange();
      rango.selectNodeContents(el);
      return new Set([...rango.getClientRects()].map((r) => Math.round(r.top))).size;
    });
    expect(lineas).toBe(1);
    await expectSinScrollHorizontal(page);
  });
}

test("el seguimiento dice que está cargando, con texto a la vista", async ({ page }) => {
  // El HTML servido trae el esqueleto antes que el caso (streaming): se lee tal cual, sin carreras.
  const html = await (await page.request.get("/seguimiento/codigo-que-no-existe-0000000000")).text();
  expect(html).toMatch(/<p aria-hidden="true"[^>]*>Cargando el estado de tu caso…<\/p>/);
});
