import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import {
  expect123Visible,
  expectBannerDemo,
  expectBannerDemoPegado,
  expectSinScrollHorizontal,
} from "../support/invariantes";
import { irA } from "../support/navegacion";
import { telefonosEn, registrarRespuestas, expectSinTelefonos } from "../support/telefonos";
import { VISTA_MOVIL } from "../support/matriz";

/**
 * Pruebas de las pruebas (mutation testing a nivel de página). Un E2E que nunca puede fallar no
 * vale nada, y "pasa en verde" no demuestra que detecte el defecto que dice vigilar. Aquí se
 * ROMPE a propósito la página ya renderizada (lo que haría una regresión de CSS/JSX) y se exige
 * que cada invariante falle. Si una de estas pruebas pasa a verde sin que el invariante lance,
 * el invariante está muerto.
 *
 * Alcance honesto: la mutación es sobre el DOM/CSS en el navegador, no sobre el código fuente.
 * Es determinista, corre en cada CI y prueba el detector; la mutación de CÓDIGO (quitar
 * <DemoBanner /> del layout, etc.) se hizo a mano y su evidencia va en la descripción del PR.
 */
test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

const REGION_BANNER = '[aria-label="Aviso de versión de demostración"]';

test.describe("cada invariante detecta su defecto", () => {
  test("scroll horizontal: un elemento más ancho que la ventana", async ({ page }) => {
    await irA(page, "/preguntas-frecuentes");
    await expectSinScrollHorizontal(page); // control: la página sana pasa
    await page.addStyleTag({ content: "main { min-width: 900px; }" });
    await expect(expectSinScrollHorizontal(page)).rejects.toThrow();
  });

  test("scroll horizontal: contenido recortado con overflow-x:hidden en body (el desborde 'escondido')", async ({ page }) => {
    await irA(page, "/preguntas-frecuentes");
    await page.addStyleTag({ content: "main { min-width: 900px; } body { overflow-x: hidden; }" });
    // El scroll desaparece, pero el contenido sigue fuera de pantalla: el detector de elementos lo caza.
    await expect(expectSinScrollHorizontal(page)).rejects.toThrow();
  });

  test("aviso de demo: eliminado del DOM", async ({ page }) => {
    await irA(page, "/preguntas-frecuentes");
    await expectBannerDemo(page);
    await page.locator(REGION_BANNER).evaluate((el) => el.remove());
    await expect(expectBannerDemo(page)).rejects.toThrow();
  });

  test("aviso de demo: oculto con CSS", async ({ page }) => {
    await irA(page, "/preguntas-frecuentes");
    await page.addStyleTag({ content: `${REGION_BANNER} { display: none !important; }` });
    await expect(expectBannerDemo(page)).rejects.toThrow();
  });

  test("aviso de demo: deja de ser sticky", async ({ page }) => {
    await irA(page, "/preguntas-frecuentes");
    await expectBannerDemoPegado(page);
    await page.addStyleTag({ content: `${REGION_BANNER} { position: static !important; }` });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(expectBannerDemoPegado(page)).rejects.toThrow();
  });

  test("123: el enlace desaparece o queda oculto", async ({ page }) => {
    await irA(page, "/preguntas-frecuentes");
    await expect123Visible(page);
    await page.addStyleTag({ content: 'a[href="tel:123"] { display: none !important; }' });
    await expect(expect123Visible(page)).rejects.toThrow();
  });

  test("teléfonos: se detecta uno dentro del HTML", async ({ page }) => {
    await irA(page, "/preguntas-frecuentes");
    const red = registrarRespuestas(page);
    await expectSinTelefonos(page, red); // control: la página sana pasa
    await page.evaluate(() => {
      const p = document.createElement("p");
      p.textContent = "Contacto: 310 555 1234";
      document.body.append(p);
    });
    await expect(expectSinTelefonos(page, red)).rejects.toThrow();
  });

  test("teléfonos: se detecta uno dentro de una respuesta de red", async ({ page }) => {
    const red = registrarRespuestas(page);
    await page.route("**/api/mapa", (ruta) => ruta.fulfill({ json: { data: [], contacto: "+57 3105551234" } }));
    await irA(page, "/preguntas-frecuentes");
    await page.evaluate(() => fetch("/api/mapa").then((r) => r.text()));
    await expect(expectSinTelefonos(page, red)).rejects.toThrow();
  });

  test("accesibilidad: una imagen sin texto alternativo rompe axe", async ({ page }, info) => {
    await irA(page, "/preguntas-frecuentes");
    await expectAccesible(page, info); // control: la página sana pasa
    await page.evaluate(() => {
      const img = document.createElement("img");
      img.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
      document.querySelector("main")!.append(img);
    });
    await expect(expectAccesible(page, info)).rejects.toThrow();
  });
});

test.describe("el detector de teléfonos", () => {
  const DEBEN_DETECTARSE = [
    "310 555 1234",
    "3105551234",
    "+57 310 555 1234",
    "57-310-555-1234",
    "310.555.1234",
    "llámame al 3205550000 gracias",
    "itemId=af398905-0434-4cde-a5a6-38d441517391 llama al 3105551234",
  ];
  // Cifras largas que contienen 10 dígitos seguidos NO son teléfonos (marcas de tiempo, ids).
  const NO_DEBEN_DETECTARSE = ["1765000000000", "id=12345678901234", "5 niños y 3 adultos", "2026-12-15", "nit 900123456", "123", "itemId=af398905-0434-4cde-a5a6-38d441517391"];

  for (const texto of DEBEN_DETECTARSE) {
    test(`detecta «${texto}»`, () => {
      expect(telefonosEn(texto).length).toBeGreaterThan(0);
    });
  }
  for (const texto of NO_DEBEN_DETECTARSE) {
    test(`ignora «${texto}»`, () => {
      expect(telefonosEn(texto)).toEqual([]);
    });
  }
});
