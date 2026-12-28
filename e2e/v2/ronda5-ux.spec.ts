import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { irA } from "../support/navegacion";
import { CLAVE_SEGUIMIENTO } from "../../src/lib/almacen-seguimiento";

/**
 * Ronda 5 de UX: celular en horizontal (nada fijo tapa títulos, llamar ni el menú), zonas de toque de
 * 44 px, detalle del mapa entero a 320 y alerta roja con dos números. Todo se MIDE en el navegador.
 */

const TOKEN_EJEMPLO = "demo-seguimiento-ejemplo-solo-lectura-00001";
/** Alto mínimo táctil, con medio px de holgura por el redondeo del navegador. */
const TACTIL_PX = 43.5;

const panelDelMenu = (page: Page) => page.getByRole("navigation", { name: "Menú de Puente" }).locator("..");

async function abrirMenu(page: Page) {
  const panel = panelDelMenu(page);
  // Antes de hidratar, el <details> abre sin medir: se reintenta hasta que el JS haya medido.
  await expect(async () => {
    if (!(await panel.isVisible())) await page.getByText("Menú", { exact: true }).click();
    await expect(page.locator("details", { has: panel })).toHaveAttribute("style", /--menu-abajo/, { timeout: 1_000 });
  }).toPass();
  return panel;
}

const posicion = (elemento: Locator) => elemento.evaluate((el) => getComputedStyle(el).position);

/** Nada encima: lo que hay en el centro y en los bordes superior e inferior del elemento es él mismo. */
const sinTapar = (elemento: Locator) =>
  elemento.evaluate((el) => {
    const c = el.getBoundingClientRect();
    const x = c.left + c.width / 2;
    return [c.top + 2, c.top + c.height / 2, c.bottom - 2].every((y) => el.contains(document.elementFromPoint(x, y)));
  });

async function expectTactil(elemento: Locator) {
  await expect(elemento).toBeVisible();
  const caja = (await elemento.boundingBox())!;
  expect(Math.min(caja.width, caja.height), `${await elemento.textContent()} mide ${caja.width}x${caja.height}`).toBeGreaterThanOrEqual(TACTIL_PX);
}

for (const vista of [
  { ancho: 568, alto: 320 },
  { ancho: 844, alto: 390 },
]) {
  test.describe(`horizontal ${vista.ancho}x${vista.alto}`, () => {
    // Un celular girado: táctil, que es lo que suelta el aviso de demo (en escritorio sigue fijo).
    test.use({ viewport: { width: vista.ancho, height: vista.alto }, hasTouch: true });

    for (const ruta of ["/", "/sos", "/solicitar", "/mapa", "/recursos", "/buscar-persona", "/sos/atrapado", `/seguimiento/${TOKEN_EJEMPLO}`]) {
      test(`${ruta}: el título (en la portada, llamar) entra en la primera pantalla y nada lo tapa`, async ({ page }) => {
        await irA(page, ruta);
        // Los tres avisos siguen ahí: compactar no es quitar.
        for (const aviso of [
          page.getByRole("region", { name: "Aviso de versión de demostración" }),
          page.getByRole("region", { name: "Aviso de seguridad" }),
          page.getByRole("status").filter({ hasText: "SIMULACRO" }),
        ]) {
          await expect(aviso).toBeVisible();
        }
        await expect(page.getByRole("region", { name: "Aviso de seguridad" }).locator('a[href="tel:123"]')).toBeInViewport({ ratio: 1 });
        expect(await posicion(page.getByRole("region", { name: "Aviso de versión de demostración" }))).toBe("static");
        // La barra inferior (solo bajo `md`) sigue fija, con "Llamar" a mano, pero compacta.
        const barra = page.getByRole("navigation", { name: "Acciones rápidas" });
        if (await barra.isVisible()) {
          expect(await posicion(barra)).toBe("fixed");
          expect((await barra.boundingBox())!.height).toBeLessThanOrEqual(46);
          await expectTactil(barra.getByRole("link", { name: /^Llamar al 123/ }));
        }

        // La portada tiene un héroe de varias líneas y su botón de llamar va antes: allí se mide el botón.
        const clave =
          ruta === "/"
            ? page.getByRole("main").locator('a[href="tel:123"]').first()
            : page.getByRole("heading", { level: 1 }).first();
        await expect(clave).toBeInViewport({ ratio: 1 });
        await expect.poll(() => sinTapar(clave), { message: "algo lo tapa" }).toBe(true);
        await expectSinScrollHorizontal(page);
      });
    }

    test("/sos: el botón de llamar se ve y recibe el toque al cargar", async ({ page }) => {
      await irA(page, "/sos");
      const llamar = page.getByRole("main").getByRole("link", { name: /^Llamar al 123/ }).first();
      await expect(llamar).toBeInViewport({ ratio: 0.5 });
      await llamar.click({ trial: true });
    });

    test("con un caso guardado, 'Borrar' va al lado de la barra y no tapa el título", async ({ page }) => {
      await page.addInitScript(([clave, t]) => localStorage.setItem(clave, t), [CLAVE_SEGUIMIENTO, TOKEN_EJEMPLO] as const);
      await irA(page, "/solicitar");
      const borrar = page.getByRole("button", { name: "Borrar este caso de este teléfono" }).filter({ visible: true });
      const barra = page.getByRole("navigation", { name: "Acciones rápidas" });
      // Desde `md` la barra y la franja no existen (ahí el control está en la cabecera).
      test.skip(vista.ancho >= 768, "sin barra inferior");
      await expectTactil(borrar);
      const [f, b] = [(await borrar.boundingBox())!, (await barra.boundingBox())!];
      expect(f.x, "lado a lado").toBeGreaterThanOrEqual(b.x + b.width - 1);
      expect(f.y + f.height).toBeLessThanOrEqual(vista.alto + 0.5);
      const titulo = page.getByRole("heading", { level: 1 }).first();
      await expect.poll(() => sinTapar(titulo), { message: "algo tapa el título" }).toBe(true);
      // Al confirmar, la franja ocupa el ancho y sus dos botones reciben el toque.
      await borrar.click();
      await page.getByRole("button", { name: "Sí, borrar de este teléfono" }).click({ trial: true });
      await page.getByRole("button", { name: "Cancelar" }).click();
      await expect(borrar).toBeVisible();
    });

    for (const conCaso of [false, true]) {
      test(`el menú no se sale de la pantalla y llega hasta el final${conCaso ? " con un caso guardado" : ""}`, async ({ page }, info) => {
        if (conCaso) await page.addInitScript(([clave, t]) => localStorage.setItem(clave, t), [CLAVE_SEGUIMIENTO, TOKEN_EJEMPLO] as const);
        await irA(page, "/solicitar");
        const panel = await abrirMenu(page);
        await expect
          .poll(async () => {
            const c = (await panel.boundingBox())!;
            return c.y >= 0 && c.y + c.height <= vista.alto + 0.5;
          }, { message: "el panel se sale de la pantalla" })
          .toBe(true);
        // Con el menú abierto el número de emergencia sigue a la vista.
        await expect(page.getByRole("region", { name: "Aviso de seguridad" }).locator('a[href="tel:123"]')).toBeInViewport();
        const ultimo = panel.getByRole("button", { name: /^Automático/ });
        await ultimo.scrollIntoViewIfNeeded();
        await ultimo.click({ trial: true });
        await expectAccesible(page, info);
      });
    }
  });
}

test.describe("escritorio bajo (ventana chica o mucho zoom, sin táctil)", () => {
  test.use({ viewport: { width: 1280, height: 400 }, hasTouch: false, isMobile: false });

  test("el aviso de demo sigue fijo al bajar", async ({ page }) => {
    await irA(page, "/recursos");
    const demo = page.getByRole("region", { name: "Aviso de versión de demostración" });
    expect(await posicion(demo)).toBe("sticky");
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(demo).toBeInViewport();
  });
});

test.describe("320x568", () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test("los enlaces que van solos miden 44 px", async ({ page }) => {
    const casos: [string, (p: Page) => Locator][] = [
      ["/recursos/inundacion", (p) => p.getByRole("link", { name: "Volver a recursos" })],
      ["/sos/atrapado/ubicacion", (p) => p.getByRole("main").getByRole("link", { name: "Volver", exact: true })],
      ["/para-empresas", (p) => p.getByRole("link", { name: /^Ver las pruebas automáticas/ })],
      ["/hoja-de-ruta", (p) => p.getByRole("link", { name: /^Código de la solicitud/ }).first()],
      ["/sos?elegir=pais#fuera-de-colombia", (p) => p.getByRole("link", { name: "Perú", exact: true })],
    ];
    for (const [ruta, enlace] of casos) {
      await page.goto(ruta);
      const objetivo = enlace(page);
      // La lista de países puede venir plegada: se abre lo que la contenga.
      await objetivo.evaluate((el) => {
        for (let d = el.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
      });
      await expectTactil(objetivo);
      await expectSinScrollHorizontal(page);
    }
  });

  test("el botón Enviar del seguimiento mide 44 px", async ({ page }) => {
    await irA(page, `/seguimiento/${TOKEN_EJEMPLO}`);
    await expectTactil(page.getByRole("button", { name: "Enviar", exact: true }).first());
  });

  test("mapa: zoom de 44 px y el detalle de cada zona entra entero en el mapa", async ({ page }) => {
    await irA(page, "/mapa");
    const vistaMapa = page.getByRole("button", { name: /Mapa/ }).first();
    await expect(async () => {
      if ((await page.locator(".marcador-zona").count()) === 0) await vistaMapa.click();
      await expect(page.locator(".marcador-zona").first()).toBeVisible({ timeout: 2_000 });
    }).toPass();
    await expectTactil(page.getByRole("button", { name: "Acercar el mapa", exact: true }));
    await expectTactil(page.getByRole("button", { name: "Alejar el mapa", exact: true }));
    // La zona de toque de cada marcador, aunque el círculo se vea más chico.
    const toque = await page
      .locator(".marcador-zona")
      .evaluateAll((todos) => todos.map((el) => parseFloat(getComputedStyle(el, "::after").width)));
    expect(Math.min(...toque)).toBeGreaterThanOrEqual(TACTIL_PX);

    const zonas = page.locator(".marcador-zona:not([aria-label^='Grupo'])");
    const total = await zonas.count();
    expect(total, "el seed demo pinta zonas sueltas").toBeGreaterThan(0);
    for (let i = 0; i < total; i++) {
      await zonas.nth(i).evaluate((el: HTMLElement) => el.click());
      const detalle = page.locator(".maplibregl-popup");
      await expect
        .poll(
          async () => {
            const [d, m] = await Promise.all([detalle.boundingBox(), page.locator(".maplibregl-map").boundingBox()]);
            return (
              d !== null && m !== null && d.x >= m.x - 0.5 && d.x + d.width <= m.x + m.width + 0.5 &&
              d.y >= m.y - 0.5 && d.y + d.height <= m.y + m.height + 0.5
            );
          },
          { message: `detalle recortado: ${await zonas.nth(i).getAttribute("aria-label")}` },
        )
        .toBe(true);
      await page.locator(".maplibregl-popup-close-button").evaluate((el: HTMLElement) => el.click());
    }
  });

  test("alerta roja con dos números: el texto va en su fila y los dos botones debajo", async ({ page }) => {
    await irA(page, "/?pais=MX");
    const banda = page.getByRole("region", { name: "Aviso de seguridad" });
    const texto = (await banda.locator("p").first().boundingBox())!;
    const [uno, dos] = [banda.locator('a[href="tel:911"]'), banda.locator('a[href="tel:112"]')];
    await expectTactil(uno);
    await expectTactil(dos);
    expect((await uno.boundingBox())!.y).toBeGreaterThanOrEqual(texto.y + texto.height - 0.5);
    expect(texto.width, "el texto quedó aplastado junto a los botones").toBeGreaterThanOrEqual(260);
    expect((await banda.boundingBox())!.height).toBeLessThanOrEqual(150);
    await expectSinScrollHorizontal(page);
  });
});
