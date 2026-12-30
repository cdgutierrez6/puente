import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { TOKEN_EJEMPLO_SOLO_LECTURA, ENLACE_CASO_EJEMPLO, RUTA_CASO_EJEMPLO } from "../../src/core/demo/caso-ejemplo";
import { elegirLugar, simularGeoColombia } from "../support/geo-ejemplo";

/** Ronda 3 de UX: buscador del mapa, entrada a /seguimiento sin código y foco bajo la barra móvil. */

async function sinViolacionesAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations).toEqual([]);
}

test("«Buscar municipio» filtra también los marcadores del mapa", async ({ page }) => {
  await page.goto("/mapa");
  await page.getByRole("button", { name: "Mapa", exact: true }).click();
  const marcadores = page.locator(".marcador-zona");
  await expect(marcadores.first()).toBeVisible();
  const antes = await marcadores.count();
  expect(antes).toBeGreaterThan(1);

  await page.getByText("Filtrar zonas").click();
  await page.getByLabel("Buscar municipio").fill("Pereira");
  await expect(marcadores).toHaveCount(1);
  await expect(marcadores).toHaveAttribute("aria-label", /^Pereira:/);
  // La vista se ajusta: el marcador que queda está dentro del lienzo.
  const lienzo = await page.getByRole("region", { name: /^Mapa de zonas/ }).boundingBox();
  const marcador = await marcadores.boundingBox();
  expect(lienzo && marcador).toBeTruthy();
  const centroX = marcador!.x + marcador!.width / 2;
  const centroY = marcador!.y + marcador!.height / 2;
  expect(Math.abs(centroX - (lienzo!.x + lienzo!.width / 2))).toBeLessThan(lienzo!.width / 4);
  expect(Math.abs(centroY - (lienzo!.y + lienzo!.height / 2))).toBeLessThan(lienzo!.height / 4);

  await page.getByLabel("Buscar municipio").fill("");
  await expect(marcadores).toHaveCount(antes);
});

test.describe("/seguimiento sin código", () => {
  test("responde 200, no indexa ni filtra referencia y abre el caso al pegar el enlace", async ({ page }) => {
    const respuesta = await page.goto("/seguimiento");
    expect(respuesta?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");
    await expect(page.getByRole("link", { name: ENLACE_CASO_EJEMPLO })).toHaveAttribute("href", RUTA_CASO_EJEMPLO);
    await sinViolacionesAxe(page);

    const campo = page.getByLabel("Pega tu enlace o código de seguimiento");
    const boton = page.getByRole("button", { name: "Abrir mi seguimiento" });
    await campo.fill("no es un código");
    await boton.click();
    await expect(campo).toHaveAttribute("aria-invalid", "true");
    await expect(campo).toBeFocused();
    await expect(page).toHaveURL(/\/seguimiento$/);

    await campo.fill(`https://otro.invalid/seguimiento/${TOKEN_EJEMPLO_SOLO_LECTURA}`);
    await campo.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${RUTA_CASO_EJEMPLO}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("sin JavaScript, enviar no deja el código en la URL", async ({ browser, baseURL }) => {
    const contexto = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await contexto.newPage();
    await page.goto("/seguimiento");
    await page.locator("#codigo-seguimiento").fill(TOKEN_EJEMPLO_SOLO_LECTURA);
    await page.locator("#codigo-seguimiento").press("Enter");
    await page.waitForLoadState();
    expect(page.url()).not.toContain(TOKEN_EJEMPLO_SOLO_LECTURA);
    // Se mira el HTML servido: al apagar JavaScript así, Chromium no pinta <noscript>.
    const html = await (await page.request.get("/seguimiento")).text();
    expect(html).toMatch(/<noscript><p[^>]*>Este botón necesita JavaScript\./);
    await contexto.close();
  });
});

test("al terminar /solicitar se ofrece el propio seguimiento y el panel de ejemplo", async ({ page }) => {
  await simularGeoColombia(page);
  await page.goto("/solicitar");
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: /Agua/ }).click();
  await page.getByRole("button", { name: "Enviar ya con esto" }).click();
  await page.getByRole("checkbox", { name: /Entiendo que uso datos ficticios/ }).check();
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Solicitud ficticia registrada" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Verla en el panel de ejemplo" })).toHaveAttribute("href", "/demo/panel");
});

/** Reproduce sin depender del azar la banda que llega tarde por streaming (aviso de simulacro). */
const insertarBandaTardia = (page: Page) =>
  page.evaluate(() => {
    const banda = document.createElement("div");
    banda.style.cssText = "height:60px;flex:none";
    document.querySelector("header")!.before(banda);
  });

test.describe("barra inferior móvil", () => {
  test("una banda que llega tarde no deja el control enfocado bajo la barra", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/solicitar?modo=escribir");
    await expect(page.getByRole("combobox", { name: /Municipio/ })).toBeEnabled();
    const tapado = () =>
      page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Acciones rápidas"]')!;
        return Math.round(document.activeElement!.getBoundingClientRect().bottom - nav.getBoundingClientRect().top);
      });
    // Se tabula hasta un control del contenido que quede a menos de 60 px de la barra.
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const enContenido = await page.evaluate(() => Boolean(document.activeElement?.closest("main")));
      if (enContenido && (await tapado()) > -60) break;
    }
    expect(await tapado()).toBeGreaterThan(-60);
    await insertarBandaTardia(page);
    await expect.poll(tapado).toBeLessThanOrEqual(0);
  });

  for (const [ancho, alto] of [[320, 568], [320, 700], [360, 640], [390, 844], [414, 736]] as const) {
    test(`con el teclado, ningún control enfocado queda bajo la barra (${ancho}x${alto})`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: alto });
      await page.goto("/solicitar?modo=escribir");
      const barra = page.getByRole("navigation", { name: "Acciones rápidas" });
      await expect(barra).toBeVisible();
      await expect(page.getByRole("combobox", { name: /Municipio/ })).toBeEnabled();

      for (let i = 0; i < 30; i++) {
        await page.keyboard.press("Tab");
        await expect
          .poll(
            () =>
              page.evaluate(() => {
                const control = document.activeElement;
                const nav = document.querySelector('nav[aria-label="Acciones rápidas"]');
                if (!control || !nav || !control.closest("main, footer")) return 0;
                return Math.max(0, Math.round(control.getBoundingClientRect().bottom - nav.getBoundingClientRect().top));
              }),
            { message: `parada ${i}: píxeles tapados` },
          )
          .toBe(0);
      }
    });
  }
});
