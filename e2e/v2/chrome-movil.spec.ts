import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { irA } from "../support/navegacion";
import { elegirLugar, simularGeoColombia } from "../support/geo-ejemplo";

/**
 * Chrome superior compacto en celular (v2). Medido con el diseño anterior en 375x812: tres avisos
 * apilados (DEMO, barra roja del 123 y banda de SIMULACRO) ocupaban ~384 px de 812 (47 %) antes de
 * que empezara el contenido. Este spec MIDE en un navegador real, porque un test de marcado no ve
 * cuánto ocupa algo.
 *
 * Qué defiende:
 *  - la región DEMO, la barra del 123 y la banda de SIMULACRO se MIDEN por separado y las tres tienen que
 *    estar presentes (si una desaparece el bloque se encogería y la medición pasaría en vacío);
 *  - sin scroll horizontal en ningún ancho (WCAG 1.4.10, reflow a 320 px);
 *  - en celular el aviso DEMO NO flota (position:static) y en escritorio SÍ (sticky): es lo que el cambio promete;
 *  - la fila plegada del DEMO ya advierte "no escribas datos reales" sin pulsar nada;
 *  - en /solicitar el botón principal del paso 1 no queda bajo la barra inferior fija;
 *  - los tres avisos juntos ocupan <= 30 % de la altura del viewport y <= 170 px (el diseño apunta a ~25 %);
 *  - el h1 de la página se ve sin hacer scroll, también en 320x568;
 *  - el enlace `tel:` de emergencia está en la primera pantalla y su zona táctil mide >= 44 px;
 *  - NADA se borró: el aviso de demo y el de simulacro (con "Qué falta para el piloto") siguen
 *    alcanzables con el teclado desde "Ver detalles";
 *  - axe sin violaciones serias con el aviso plegado y con el aviso desplegado;
 *  - en escritorio los avisos siguen completos, sin botón de "Ver detalles".
 *
 * Corre en `v2` y en `v2-pixel-7` (ambos contra el servidor v2 en modo demo).
 */

const VISTAS = [
  { nombre: "320x568", ancho: 320, alto: 568 },
  { nombre: "375x812", ancho: 375, alto: 812 },
  { nombre: "412x915", ancho: 412, alto: 915 },
] as const;

const RUTAS = ["/", "/sos", "/solicitar", "/mapa"] as const;

/** Fracción máxima de la altura del viewport que puede ocupar el bloque de avisos. */
const FRACCION_MAXIMA = 0.3;
/**
 * Tope absoluto además del proporcional: en un teléfono alto (412x915) el 30 % serían 274 px y los
 * avisos podrían volver a inflarse sin que nada fallara. Diseño actual: DEMO 44 + barra del 123 ~55
 * + simulacro 44 = ~145 px. Medido con el diseño anterior: 192 px en 375x812 y 212 px en 320x568.
 */
const ALTO_MAXIMO_PX = 170;
const TACTIL_MINIMO_PX = 44;
/** Alto aproximado de la primera línea de un h1 (los de v2 miden 32 px o más por línea). */
const PRIMERA_LINEA_H1_PX = 32;

const REGION_DEMO = (p: Page) => p.getByRole("region", { name: "Aviso de versión de demostración" });
const REGION_123 = (p: Page) => p.getByRole("region", { name: "Aviso de seguridad" });
/** SIMULACRO solo se pinta con un incidente de ejercicio activo; el seed demo lo es. */
const BANDA_SIMULACRO = (p: Page) => p.getByRole("status").filter({ hasText: /SIMULACRO/ });

/**
 * Borde inferior (px desde el techo del viewport, sin scroll) del último de los TRES avisos conocidos.
 * Falla si alguno no está: un bloque al que le falta una banda mide menos y pasaría la cota sin haber
 * medido lo que dice medir. Se mide por rol y nombre, no por un selector genérico de texto (que podría
 * capturar otro `status` más abajo en la página).
 */
async function alturaDelBloqueDeAvisos(page: Page): Promise<number> {
  const bordes: number[] = [];
  for (const [nombre, aviso] of [
    ["DEMO", REGION_DEMO(page)],
    ["123", REGION_123(page)],
    ["SIMULACRO", BANDA_SIMULACRO(page)],
  ] as const) {
    await expect(aviso, `falta el aviso ${nombre}: la medición del bloque sería en vacío`).toBeVisible();
    const caja = await aviso.boundingBox();
    expect(caja, `el aviso ${nombre} no tiene caja`).not.toBeNull();
    bordes.push((caja?.y ?? 0) + (caja?.height ?? 0));
  }
  return Math.max(...bordes);
}

/** Sin scroll horizontal: lo que desborda a 320 px incumple el reflow de WCAG 1.4.10. */
const desborda = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

for (const vista of VISTAS) {
  test.describe(`chrome superior compacto en ${vista.nombre}`, () => {
    test.use({ viewport: { width: vista.ancho, height: vista.alto } });

    for (const ruta of RUTAS) {
      test(`${ruta}: avisos <= ${FRACCION_MAXIMA * 100} % del alto, h1 y 123 sin scroll`, async ({ page }) => {
        await irA(page, ruta);
        await expect(REGION_DEMO(page)).toBeVisible();
        await expect(REGION_123(page)).toBeVisible();
        await expect(BANDA_SIMULACRO(page)).toBeVisible();
        expect(await desborda(page), `${ruta} desborda en horizontal a ${vista.ancho} px`).toBe(false);

        const bloque = await alturaDelBloqueDeAvisos(page);
        expect(
          bloque / vista.alto,
          `los avisos ocupan ${Math.round(bloque)} px de ${vista.alto} (máximo ${FRACCION_MAXIMA * 100} %)`,
        ).toBeLessThanOrEqual(FRACCION_MAXIMA);
        expect(bloque, `los avisos miden ${Math.round(bloque)} px (tope ${ALTO_MAXIMO_PX})`).toBeLessThanOrEqual(ALTO_MAXIMO_PX);

        // "Se ve sin scroll" = su primera línea cabe en pantalla. No se exige el h1 ENTERO: el de la portada
        // son 4 líneas grandes en 320 px y su ilustración queda fuera del alcance del chrome superior.
        const h1 = await page.getByRole("heading", { level: 1 }).first().boundingBox();
        expect(h1, "la página no tiene h1").not.toBeNull();
        expect((h1?.y ?? Infinity) + PRIMERA_LINEA_H1_PX, "el h1 no se ve sin hacer scroll").toBeLessThanOrEqual(vista.alto);

        const tel = REGION_123(page).locator('a[href^="tel:"]');
        await expect(tel, "el enlace tel: de emergencia no está en la primera pantalla").toBeInViewport({ ratio: 1 });
        const caja = await tel.boundingBox();
        expect(caja?.height ?? 0, "zona táctil del tel: menor a 44 px").toBeGreaterThanOrEqual(TACTIL_MINIMO_PX - 0.5);
      });
    }

    test("nada se borró: demo y simulacro se abren con el teclado y conservan su enlace", async ({ page }) => {
      await irA(page, "/");

      // Sin filtrar por nombre: al abrirse, su texto pasa de "Ver detalles" a "Ocultar". Es el único botón de la banda.
      const botonDemo = REGION_DEMO(page).getByRole("button");
      await expect(botonDemo).toContainText("Ver detalles");
      await expect(botonDemo).toHaveAttribute("aria-expanded", "false");
      expect((await botonDemo.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TACTIL_MINIMO_PX - 0.5);

      // `toPass`: `main` es HTML del servidor y llega antes de que React hidrate el botón. Una pulsación
      // anterior a la hidratación se pierde; se reintenta la acción ENTERA, no solo la aserción.
      await expect(async () => {
        await botonDemo.focus();
        await page.keyboard.press("Enter");
        await expect(botonDemo).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 });
      }).toPass();
      await expect(REGION_DEMO(page).getByText(/No ingreses datos reales/)).toBeVisible();
      await expect(REGION_DEMO(page).getByRole("link", { name: "Qué falta para el piloto" })).toBeVisible();
      await expectAccesible(page, test.info());

      const botonSimulacro = BANDA_SIMULACRO(page).getByRole("button");
      await expect(async () => {
        await botonSimulacro.focus();
        await page.keyboard.press("Space");
        await expect(botonSimulacro).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 });
      }).toPass();
      await expect(BANDA_SIMULACRO(page).getByText(/no una emergencia real/)).toBeVisible();
      expect((await botonSimulacro.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(TACTIL_MINIMO_PX - 0.5);

      // Plegado otra vez: vuelve a ocupar poco.
      await botonDemo.click();
      await expect(botonDemo).toHaveAttribute("aria-expanded", "false");
      await botonSimulacro.click();
      await expect(botonSimulacro).toHaveAttribute("aria-expanded", "false");
      expect((await alturaDelBloqueDeAvisos(page)) / vista.alto).toBeLessThanOrEqual(FRACCION_MAXIMA);
    });

    test("en celular el aviso DEMO no flota, y su fila plegada ya advierte 'no escribas datos reales'", async ({ page }) => {
      await irA(page, "/");
      const posicion = await REGION_DEMO(page).evaluate((el) => getComputedStyle(el).position);
      expect(posicion, "el DEMO flota sobre el contenido en celular").toBe("static");
      // Sin pulsar nada: lo que ve quien llega y no abre los detalles.
      await expect(REGION_DEMO(page).getByRole("button")).toContainText(/no escribas datos reales/i);
    });

    test("axe sin violaciones serias con los avisos plegados", async ({ page }, info) => {
      await irA(page, "/");
      await expectAccesible(page, info);
    });
  });
}

/** true si en el centro del elemento el toque le llega a él (ninguna banda fija lo tapa). */
const recibeElToque = (elemento: Locator) =>
  elemento.evaluate((el) => {
    const c = el.getBoundingClientRect();
    const arriba = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2);
    return arriba !== null && (el === arriba || el.contains(arriba));
  });

test.describe("/solicitar: ninguna banda de botones tapa las opciones ni la alerta de llamada", () => {
  for (const vista of [
    { nombre: "430x960", ancho: 430, alto: 960 },
    { nombre: "1920x1080", ancho: 1920, alto: 1080 },
  ]) {
    test(`${vista.nombre}: el pie del paso no es fijo y el tel: de la alerta recibe el toque`, async ({ page }) => {
      await page.setViewportSize({ width: vista.ancho, height: vista.alto });
      await simularGeoColombia(page);
      await irA(page, "/solicitar");
      const siguiente = page.getByRole("button", { name: "Siguiente" });
      expect(await siguiente.evaluate((el) => getComputedStyle(el.parentElement as Element).position)).toBe("static");
      await elegirLugar(page);
      await siguiente.click();
      const rescate = page.getByRole("button", { name: "Rescate o búsqueda" });
      await rescate.click();
      const alerta = page.getByRole("main").locator('a[href^="tel:"]').first();
      await alerta.scrollIntoViewIfNeeded();
      expect(await recibeElToque(alerta), "el tel: de la alerta está tapado").toBe(true);
    });
  }
});

test.describe("/solicitar en celular: el botón principal no queda bajo la barra inferior", () => {
  for (const vista of VISTAS) {
    test(`${vista.nombre}: 'Siguiente' del paso 1, al final de las opciones, queda entero encima de la barra fija`, async ({ page }) => {
      await page.setViewportSize({ width: vista.ancho, height: vista.alto });
      await irA(page, "/solicitar");
      const siguiente = page.getByRole("button", { name: "Siguiente" });
      await expect(siguiente).toBeVisible();
      const barra = page.getByRole("navigation", { name: "Acciones rápidas" });
      await expect(barra).toBeVisible();
      // Los botones van en el flujo (una banda fija tapaba opciones y la alerta de llamada): se baja hasta
      // ellos y no deben quedar bajo la barra inferior, cuyo hueco se reserva al final del documento.
      await expect(async () => {
        // Hasta el final del documento: ahí el botón solo queda libre si el hueco de la barra está reservado.
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await siguiente.scrollIntoViewIfNeeded();
        expect(await recibeElToque(siguiente), "otra capa recibe el toque de 'Siguiente'").toBe(true);
        const [b, nav] = await Promise.all([siguiente.boundingBox(), barra.boundingBox()]);
        expect(b && nav, "sin caja").toBeTruthy();
        expect((b?.y ?? 0) + (b?.height ?? 0), "el botón queda bajo la barra inferior").toBeLessThanOrEqual((nav?.y ?? 0) + 0.5);
        expect(b?.y ?? -1, "el botón queda sobre el borde superior de la pantalla").toBeGreaterThanOrEqual(0);
      }).toPass();
    });
  }

  test("la advertencia de demostración sigue visible sin pulsar nada", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await irA(page, "/solicitar");
    await expect(page.getByRole("main").getByRole("button", { name: /Esto es una demostración: no escribas datos reales/ })).toBeVisible();
  });
});

test.describe("escritorio: los avisos siguen completos", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("el aviso DEMO sigue siendo sticky (solo en celular deja de flotar)", async ({ page }) => {
    await irA(page, "/");
    expect(await REGION_DEMO(page).evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
  });

  test("sin botón de 'Ver detalles' y con todo el texto a la vista", async ({ page }) => {
    await irA(page, "/");
    await expect(page.getByRole("button", { name: /ver detalles/i })).toHaveCount(0);
    await expect(REGION_DEMO(page).getByText(/No ingreses datos reales/)).toBeVisible();
    await expect(REGION_DEMO(page).getByRole("link", { name: "Qué falta para el piloto" })).toBeVisible();
    await expect(BANDA_SIMULACRO(page).getByText(/no una emergencia real/)).toBeVisible();
    await expect(REGION_123(page).getByText(/Puente no reemplaza a la línea de emergencias/)).toBeVisible();
  });
});
