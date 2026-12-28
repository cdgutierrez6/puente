import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { esperarPaginaAsentada, irA } from "../support/navegacion";
import { BOTON_INSTALAR } from "../../src/components/app-instalada/textos";
import { BOTON_ACTIVAR_VOZ } from "../../src/components/app-instalada/voz/textos";
import { TEXTOS_SIN_CONEXION } from "../../src/components/app-instalada/pantalla-sin-conexion";

/**
 * App instalable: botón, pantalla sin conexión, atajo y modo voz. El instalador nativo y el
 * micrófono NO existen en un navegador automatizado: se sustituyen por dobles. Que funcione en un
 * teléfono real no lo prueba este archivo.
 */

const enWebKit = (nombre: string) => nombre === "webkit";

/** Deja el service worker al mando, corta la red y navega. */
async function sinConexion(page: Page, ruta: string) {
  await irA(page, "/en-tu-celular");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await esperarPaginaAsentada(page);
  await page.context().setOffline(true);
  await page.goto(ruta);
  await expect(page.getByRole("heading", { level: 1, name: TEXTOS_SIN_CONEXION.titulo })).toBeVisible();
}

const tels = (page: Page) => page.locator('a[href^="tel:"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));

test.describe("botón de instalar", () => {
  test("sale cuando el navegador lo ofrece, después de pedir ayuda, y abre el instalador", async ({ page }) => {
    await irA(page, "/sos/atrapado");
    await esperarPaginaAsentada(page);
    await page.evaluate(() => {
      const evento = new Event("beforeinstallprompt", { cancelable: true });
      Object.assign(evento, {
        prompt: async () => void ((window as unknown as { pedido: boolean }).pedido = true),
        userChoice: Promise.resolve({ outcome: "accepted" }),
      });
      window.dispatchEvent(evento);
    });
    const boton = page.getByRole("button", { name: BOTON_INSTALAR });
    await expect(boton).toBeVisible();
    const llamar = page.locator('main a[href^="tel:"]').first();
    expect((await boton.boundingBox())!.y).toBeGreaterThan((await llamar.boundingBox())!.y);
    await boton.click();
    expect(await page.evaluate(() => (window as unknown as { pedido: boolean }).pedido)).toBe(true);
    await expect(boton).toHaveCount(0);
  });

  test("en iPhone explica los pasos", async ({ browser, baseURL }) => {
    const contexto = await browser.newContext({ baseURL, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" });
    const page = await contexto.newPage();
    await irA(page, "/sos");
    await page.getByRole("button", { name: BOTON_INSTALAR }).click();
    await expect(page.getByText(/Añadir a pantalla de inicio/)).toBeVisible();
    await contexto.close();
  });

  test("ya instalada no se ofrece", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
    await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { value: "iPhone" }));
    await irA(page, "/sos");
    await esperarPaginaAsentada(page);
    await expect(page.getByRole("button", { name: BOTON_INSTALAR })).toHaveCount(0);
  });
});

test.describe("sin conexión", () => {
  test.skip(({ browserName }) => enWebKit(browserName), "el corte de red con service worker solo se simula en Chromium");

  test("no asume país; el elegido se recuerda; la ubicación arma el mensaje; no guarda nada más", async ({ page, context }, info) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 4.60971, longitude: -74.08175, accuracy: 20 });
    const violaciones: string[] = [];
    page.on("console", (m) => /content security policy/i.test(m.text()) && violaciones.push(m.text()));
    await sinConexion(page, "/sos/atrapado");

    expect(await tels(page)).toEqual(["tel:112", "tel:911"]);
    await page.getByLabel(TEXTOS_SIN_CONEXION.pais).selectOption("CO");
    await expect(page.getByRole("link", { name: "Llamar al 123 (Colombia)" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("link", { name: "Llamar al 123 (Colombia)" })).toBeVisible();

    await page.getByRole("button", { name: TEXTOS_SIN_CONEXION.ubicacion }).click();
    await expect(page.getByText("4.60971, -74.08175", { exact: true })).toBeVisible();
    const sms = await page.getByRole("link", { name: TEXTOS_SIN_CONEXION.sms }).getAttribute("href");
    expect(decodeURIComponent(sms!)).toContain("4.60971, -74.08175");
    expect(decodeURIComponent(sms!)).toContain("llama al 123");

    expect(violaciones, "la CSP de la pantalla bloqueó algo suyo").toEqual([]);
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(["puente_pais_sin_conexion"]);
    expect(await page.evaluate(() => caches.keys())).toEqual([]);
    for (const esquema of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: esquema });
      for (const vista of [{ width: 320, height: 568 }, { width: 640, height: 320 }]) {
        await page.setViewportSize(vista);
        await expectSinScrollHorizontal(page);
        await expectAccesible(page, info);
      }
    }
    await context.setOffline(false);
  });

  test("con ?pais= en la dirección usa ese país, no el de Colombia", async ({ page, context }) => {
    await sinConexion(page, "/sos/atrapado?pais=MX");
    await expect(page.getByLabel(TEXTOS_SIN_CONEXION.pais)).toHaveValue("MX");
    expect(await tels(page)).not.toContain("tel:123");
    await context.setOffline(false);
  });

  test("con red, /sw.js no estorba: un 404 sigue siendo un 404", async ({ page, vigilante }) => {
    vigilante.permitirConsola(/404/);
    await irA(page, "/en-tu-celular");
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    const respuesta = await page.goto("/no-existe-esta-pagina");
    expect(respuesta!.status()).toBe(404);
  });
});

test("el atajo abre la pantalla de atrapado con el país guardado", async ({ page }) => {
  await irA(page, "/en-tu-celular");
  await page.getByLabel("País para la pantalla sin conexión").selectOption("MX");
  await page.goto("/sos/atrapado?origen=app");
  await expect(page).toHaveURL(/\/sos\/atrapado\?pais=MX$/);
});

test.describe("modo voz", () => {
  /** Reconocimiento falso: el test decide qué "oyó" llamando a `window.oir(...)`. */
  async function vozFalsa(page: Page) {
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown>;
      class Voz {
        onresult: ((e: unknown) => void) | null = null;
        start() {
          w.oir = (texto: string) => this.onresult?.({ results: [[{ transcript: texto }]] });
        }
        abort() {}
      }
      w.SpeechRecognition = Voz;
      w.webkitSpeechRecognition = Voz;
    });
  }
  const oir = (page: Page, texto: string) => page.evaluate((t) => (window as unknown as { oir: (s: string) => void }).oir(t), texto);

  test("apagado por defecto; activado, «atrapado» abre la pantalla y «llamar» muestra el botón", async ({ page }) => {
    await vozFalsa(page);
    await irA(page, "/en-tu-celular");
    await expect(page.getByRole("region", { name: "Modo voz", exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: BOTON_ACTIVAR_VOZ }).click();
    await oir(page, "estoy atrapado");
    await expect(page).toHaveURL(/\/sos\/atrapado$/);
    const panel = page.getByRole("region", { name: "Modo voz", exact: true });
    await expect(panel.getByRole("status")).toContainText("personas atrapadas");

    await panel.getByRole("button", { name: "Cerrar" }).click();
    await page.goto("/en-tu-celular");
    await page.getByRole("main").getByRole("button", { name: "Hablar" }).click();
    await oir(page, "llamar");
    await expect(panel.getByRole("link", { name: /^Llamar al 123 \(para Colombia\)/ })).toHaveAttribute("href", "tel:123");
  });
});

for (const vista of [{ width: 320, height: 568 }, { width: 640, height: 320 }]) {
  for (const tema of ["claro", "oscuro"]) {
    test(`/en-tu-celular: axe y sin scroll horizontal a ${vista.width}x${vista.height}, tema ${tema}`, async ({ page, context, baseURL }, info) => {
      await page.setViewportSize(vista);
      await context.addCookies([{ name: "puente_apariencia", value: tema, url: baseURL! }]);
      await irA(page, "/en-tu-celular");
      await esperarPaginaAsentada(page);
      await expectAccesible(page, info);
      await expectSinScrollHorizontal(page);
    });
  }
}
