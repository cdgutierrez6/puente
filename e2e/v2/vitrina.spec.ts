import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expect123Visible, expectSinScrollHorizontal } from "../support/invariantes";
import { irA } from "../support/navegacion";
import { SELECTOR_UI_V2 } from "../support/ui-version";
import { HEROE } from "../../src/components/vitrina/contenido";
import { ROTULO_IA } from "../../src/components/vitrina/imagenes";

/**
 * Portada-vitrina (T2.1; E2E pendiente de la Ronda 2, cerrado en T10.26). Corre solo en el proyecto
 * `v2` y en los móviles (iPhone 13 WebKit / Pixel 7): la vitrina sale únicamente con
 * PUENTE_MODO=demo y PUENTE_UI=v2, que es como se levanta el servidor de estas corridas.
 *
 * NO VERIFICADO al escribirlo: necesita BD + `next build` (no hay Docker en la máquina del autor).
 * Se verifica en CI; hasta entonces es código escrito, no resultado.
 *
 * Qué defiende:
 *  - el 123 de la portada se ve SIN desplazarse en 320x568 (vertical) y 844x390 (horizontal);
 *  - el 123 aparece en el documento ANTES de cualquier botón de la vitrina (probar, apoyar,
 *    empresas): el orden de lectura y de foco es el de importancia;
 *  - axe sin violaciones serias;
 *  - esas verificaciones pueden fallar: se rompe la página a propósito y se exige que fallen
 *    (mutation test a nivel de página, igual que e2e/meta/mutaciones.spec.ts).
 */

const VISTAS = [
  { nombre: "320x568 vertical", ancho: 320, alto: 568 },
  { nombre: "844x390 horizontal", ancho: 844, alto: 390 },
] as const;

/** El 123 propio de la portada (el de la barra del shell es otro componente y no cuenta aquí). */
const ENLACE_123_PORTADA = 'main a[href="tel:123"]';

/** Texto de los botones de la vitrina (src/components/vitrina/contenido.ts: ACCIONES_HEROE). */
const ACCIONES = [/Apoyar en GitHub Sponsors/, /Ver recorrido/, /Para empresas/];

/** El 123 de la portada está dentro del área visible, sin hacer scroll. */
async function expect123EnPrimeraPantalla(page: Page): Promise<void> {
  const enlace = page.locator(ENLACE_123_PORTADA).first();
  await expect(enlace, "la portada no tiene su propio enlace tel:123").toBeAttached();
  await expect(enlace, "el 123 de la portada no cabe en la primera pantalla").toBeInViewport({ ratio: 1 });
}

/** El 123 va antes en el documento que cada botón de acción de la vitrina. */
async function expect123AntesQueLasAcciones(page: Page): Promise<void> {
  const resultado = await page.evaluate(
    ({ selector, patrones }) => {
      const tel = document.querySelector(selector);
      if (!tel) return { hay123: false, despues: [] as string[] };
      const despues: string[] = [];
      for (const patron of patrones) {
        const re = new RegExp(patron);
        const accion = [...document.querySelectorAll("main a")].find((a) => re.test(a.textContent ?? ""));
        if (!accion) {
          despues.push(`${patron} (no existe)`);
        } else if (!(tel.compareDocumentPosition(accion) & Node.DOCUMENT_POSITION_FOLLOWING)) {
          despues.push(patron);
        }
      }
      return { hay123: true, despues };
    },
    { selector: ENLACE_123_PORTADA, patrones: ACCIONES.map((r) => r.source) },
  );
  expect(resultado.hay123, "no hay 123 dentro de main").toBe(true);
  expect(resultado.despues, "acciones que quedaron ANTES del 123 (o no existen)").toEqual([]);
}

test("es la vitrina de la v2 y no la portada de persona afectada", async ({ page }) => {
  await irA(page, "/");
  await expect(page.locator(SELECTOR_UI_V2), "el servidor no está en PUENTE_UI=v2").toBeAttached();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Conectamos a quien necesita ayuda");
  await expect(page.getByRole("link", { name: /Ver recorrido/ })).toBeVisible();
});

test("el aviso de simulacro llega en el primer HTML, no empuja la página después de pintarla", async ({ request }) => {
  await request.get("/"); // calienta la lectura cacheada
  const html = await (await request.get("/")).text();
  const aviso = html.indexOf("SIMULACRO / EJERCICIO");
  expect(aviso, "la siembra del E2E declara un simulacro: el aviso debe estar").toBeGreaterThan(-1);
  expect(aviso, "el aviso llegó por streaming, después del contenido").toBeLessThan(html.indexOf("<h1"));
});

test("cada ilustración carga y muestra a la vista que fue creada con IA", async ({ page }) => {
  await irA(page, "/");
  const figuras = page.locator("main figure").filter({ has: page.locator("picture") });
  await expect(figuras).toHaveCount(3);
  for (const figura of await figuras.all()) {
    await figura.scrollIntoViewIfNeeded();
    await expect(figura.getByText(ROTULO_IA, { exact: true })).toBeVisible();
    await expect.poll(() => figura.locator("img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
});

/** La foto del héroe, entera y con su rótulo de IA, visible sin desplazarse. */
async function expectFotoEnPrimeraPantalla(page: Page): Promise<void> {
  const figura = page.locator("main figure").first();
  await expect(figura.locator("img"), "la foto del héroe no cabe en la primera pantalla").toBeInViewport({ ratio: 1 });
  await expect(figura.getByText(ROTULO_IA, { exact: true }), "el rótulo de IA no se ve").toBeInViewport({ ratio: 1 });
}

test.describe("teléfono 390x844: la foto en la primera pantalla", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("la foto sale justo después del título y se descarga una sola vez", async ({ page }) => {
    const descargas: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/portada/entrega-")) descargas.push(r.url());
    });
    await irA(page, "/");
    await expectFotoEnPrimeraPantalla(page);
    const titulo = await page.getByRole("heading", { level: 1 }).boundingBox();
    const foto = await page.locator("main figure img").first().boundingBox();
    const apoyar = await page.locator("main").getByRole("link", { name: "Apoyar en GitHub Sponsors" }).first().boundingBox();
    expect(foto!.y).toBeGreaterThanOrEqual(titulo!.y + titulo!.height);
    expect(foto!.y - (titulo!.y + titulo!.height), "algo se coló entre el título y la foto").toBeLessThanOrEqual(16);
    expect(apoyar!.y).toBeGreaterThan(foto!.y + foto!.height);
    expect(descargas).toHaveLength(1);
  });

  test("mutation: el chequeo falla si la foto vuelve al final del héroe", async ({ page }) => {
    await irA(page, "/");
    await expectFotoEnPrimeraPantalla(page); // control
    await page.addStyleTag({ content: "main figure { order: 99; }" });
    await expect(expectFotoEnPrimeraPantalla(page)).rejects.toThrow();
  });
});

for (const [ancho, alto] of [[360, 800], [390, 844], [1280, 800]] as const) {
  test.describe(`${ancho}x${alto}`, () => {
    test.use({ viewport: { width: ancho, height: alto } });

    test("el botón de apoyo y su aclaración se ven juntos en la primera pantalla", async ({ page }) => {
      await irA(page, "/");
      const main = page.locator("main");
      await expect(main.getByRole("link", { name: "Apoyar en GitHub Sponsors" }).first()).toBeInViewport({ ratio: 1 });
      await expect(main.getByText(HEROE.aclaracionApoyo)).toBeInViewport({ ratio: 1 });
      // El secundario no puede pagar el precio de la aclaración: también se ve sin desplazarse.
      if (ancho >= 1024) await expect(main.getByRole("link", { name: /Ver recorrido/ })).toBeInViewport({ ratio: 1 });
    });
  });
}

for (const [ancho, alto] of [[360, 800], [390, 844], [412, 915]] as const) {
  test.describe(`portada compacta ${ancho}x${alto}`, () => {
    test.use({ viewport: { width: ancho, height: alto } });

    test("la barra del 123 es una sola fila y el apoyo no parte «Cómo ayudarlas» ni esconde en qué se usa", async ({ page }) => {
      await irA(page, "/");
      const aviso = page.getByRole("region", { name: "Aviso de seguridad" });
      await expect(aviso).toContainText("123 en Colombia");
      expect((await aviso.boundingBox())!.height).toBeLessThanOrEqual(60);
      const main = page.locator("main");
      expect((await main.getByRole("link", { name: HEROE.enlaceAyudar.etiqueta }).boundingBox())!.height).toBeLessThanOrEqual(24);
      await expect(main.getByRole("link", { name: HEROE.enlaceUso.etiqueta })).toBeInViewport({ ratio: 1 });
    });
  });
}

test.describe("lo plegado", () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test("abierto conserva su contenido, pasa axe y no desborda a 320 px", async ({ page }, info) => {
    await irA(page, "/");
    const resumenes = page.locator("main details > summary");
    for (const resumen of await resumenes.all()) await resumen.click();
    await expect(page.locator("main details:not([open])")).toHaveCount(0);
    await expect(page.getByLabel("Comandos para correr Puente")).toBeVisible();
    await expect(page.locator("main dl").first()).toBeVisible();
    await expectSinScrollHorizontal(page);
    await expectAccesible(page, info);
  });
});

test("el puente espera fuera de pantalla y se arma al llegar a él", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await irA(page, "/");
  const puente = page.locator("main [data-puente]");
  await expect(puente).toHaveAttribute("data-puente", "esperando");
  await puente.scrollIntoViewIfNeeded();
  await expect(puente).toHaveAttribute("data-puente", "armando");
});

for (const vista of VISTAS) {
  test.describe(vista.nombre, () => {
    test.use({ viewport: { width: vista.ancho, height: vista.alto } });

    test("el 123 se ve sin desplazarse, va antes que las acciones y no hay desborde lateral", async ({ page }) => {
      await irA(page, "/");
      await expect123Visible(page);
      await expect123EnPrimeraPantalla(page);
      await expect123AntesQueLasAcciones(page);
      await expectSinScrollHorizontal(page);
    });

    test("axe sin violaciones serias", async ({ page }, info) => {
      await irA(page, "/");
      await expectAccesible(page, info);
    });
  });
}

test.describe("mutation test: los chequeos de la portada pueden fallar", () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test("el 123 empujado fuera de la primera pantalla", async ({ page }) => {
    await irA(page, "/");
    await expect123EnPrimeraPantalla(page); // control: la portada sana pasa
    await page.addStyleTag({ content: `${ENLACE_123_PORTADA} { position: relative; top: 2000px; }` });
    await expect(expect123EnPrimeraPantalla(page)).rejects.toThrow();
  });

  test("el 123 oculto", async ({ page }) => {
    await irA(page, "/");
    await page.addStyleTag({ content: `${ENLACE_123_PORTADA} { display: none !important; }` });
    await expect(expect123EnPrimeraPantalla(page)).rejects.toThrow();
  });

  test("el orden: el 123 movido DESPUÉS de los botones de la vitrina", async ({ page }) => {
    await irA(page, "/");
    await expect123AntesQueLasAcciones(page); // control: el orden sano pasa
    await page.evaluate((selector) => {
      const tel = document.querySelector(selector);
      // Se mueve el párrafo que contiene el 123 al final de <main>: lo que haría una regresión de JSX.
      const bloque = tel?.closest("p") ?? tel;
      if (bloque) document.querySelector("main")?.append(bloque);
    }, ENLACE_123_PORTADA);
    await expect(expect123AntesQueLasAcciones(page)).rejects.toThrow();
  });
});
