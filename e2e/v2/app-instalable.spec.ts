import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { esperarPaginaAsentada, irA } from "../support/navegacion";
import { BOTON_INSTALAR } from "../../src/components/app-instalada/textos";
import { BOTON_ACTIVAR_VOZ } from "../../src/components/app-instalada/voz/textos";
import { TEXTOS_SIN_CONEXION } from "../../src/components/app-instalada/pantalla-sin-conexion";
import { TEXTO_ELEGIR_PAIS } from "../../src/components/sos/textos";
import { resolverNumerosEmergencia } from "../../src/content/emergencia/resolver";
import { OPCIONES_PAIS } from "../../src/content/emergencia/paises";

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
    test.slow(); // ocho pasadas de axe (dos temas x cuatro comprobaciones): con la máquina cargada no cabe en 45 s
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 4.60971, longitude: -74.08175, accuracy: 20 });
    const violaciones: string[] = [];
    page.on("console", (m) => /content security policy/i.test(m.text()) && violaciones.push(m.text()));
    await sinConexion(page, "/sos/atrapado");

    expect(await tels(page)).toEqual(["tel:123", "tel:112", "tel:911"]);
    await expect(page.getByRole("link", { name: "Si estás en Colombia: llamar al 123" })).toBeVisible();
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

  test("un país sin número confirmado no se nombra junto a ningún número", async ({ page, context }) => {
    await sinConexion(page, "/sos/atrapado");
    for (const { codigo, nombre } of OPCIONES_PAIS.filter((p) => resolverNumerosEmergencia(p.codigo).estado === "sin-certeza")) {
      await page.getByLabel(TEXTOS_SIN_CONEXION.pais).selectOption(codigo);
      await expect(page.locator("#numeros a")).toHaveText(["Llamar al 112", "Llamar al 911"]);
      for (const zona of ["#donde", "#numeros", "#aviso"]) await expect(page.locator(zona)).not.toContainText(nombre);
      await expect(page.getByLabel(TEXTOS_SIN_CONEXION.mensaje)).not.toHaveValue(new RegExp(nombre));
    }
    await context.setOffline(false);
  });

  test("elegir otro país manda sobre ?pais= al volver a intentar sin red", async ({ page, context }) => {
    await sinConexion(page, "/sos/atrapado?pais=CO");
    await page.getByLabel(TEXTOS_SIN_CONEXION.pais).selectOption("MX");
    await page.getByRole("button", { name: TEXTOS_SIN_CONEXION.reintentar }).click();
    await expect(page).toHaveURL(/pais=MX$/);
    await expect(page.getByLabel(TEXTOS_SIN_CONEXION.pais)).toHaveValue("MX");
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
  await expect(page).toHaveURL(/\/en-tu-celular\?pais=MX$/);
  await page.goto("/sos/atrapado?origen=app");
  await expect(page).toHaveURL(/\/sos\/atrapado\?origen=app&pais=MX$/);
});

test("cambiar o quitar el país pone al día los números de /en-tu-celular", async ({ page }) => {
  await irA(page, "/en-tu-celular");
  await esperarPaginaAsentada(page);
  const selector = page.getByLabel("País para la pantalla sin conexión");
  const primero = page.locator('main a[href^="tel:"]').first();
  await selector.selectOption("MX");
  await expect(primero).toHaveAttribute("href", "tel:911");
  await selector.selectOption("CO");
  await expect(primero).toHaveAttribute("href", "tel:123");
  await expect(page).toHaveURL(/\/en-tu-celular$/);
});

test.describe("app instalada", () => {
  /** La app abierta desde su icono: `standalone` simulado. */
  const instalar = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));

  test("abrirla en frío aplica el país guardado; elegir Colombia después no rebota", async ({ page, context }) => {
    await instalar(page);
    await irA(page, "/en-tu-celular");
    await page.getByLabel("País para la pantalla sin conexión").selectOption("MX");
    for (const ruta of ["/", "/sos"]) {
      const nueva = await context.newPage();
      await instalar(nueva);
      await nueva.goto(ruta);
      await expect(nueva).toHaveURL(/\?pais=MX$/);
      if (ruta === "/sos") {
        await esperarPaginaAsentada(nueva);
        await nueva.getByText("Estoy fuera de Colombia").click();
        await nueva.getByRole("navigation", { name: TEXTO_ELEGIR_PAIS }).getByRole("link", { name: "Colombia", exact: true }).click();
        await expect(nueva).toHaveURL(/\/sos$/);
        await esperarPaginaAsentada(nueva);
        await expect(nueva).toHaveURL(/\/sos$/);
      }
      await nueva.close();
    }
  });

  test("en /sos/cerca no hay botón de voz: la pantalla promete que nada sale del teléfono", async ({ page }) => {
    await instalar(page);
    await page.addInitScript(() => localStorage.setItem("puente_voz", "1"));
    const panel = page.getByRole("region", { name: "Modo voz", exact: true });
    // Control: en la pantalla de al lado, con lo mismo, el panel SÍ sale (si no, lo de abajo no probaría nada).
    await irA(page, "/sos/atrapado");
    await esperarPaginaAsentada(page);
    await expect(panel).toBeVisible();
    await irA(page, "/sos/cerca");
    await esperarPaginaAsentada(page);
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Hablar" })).toHaveCount(0);
  });

  test("con el modo voz activado, el botón de llamar sigue en la primera pantalla a 320x568", async ({ page }) => {
    await instalar(page);
    await page.addInitScript(() => localStorage.setItem("puente_voz", "1"));
    await page.setViewportSize({ width: 320, height: 568 });
    await irA(page, "/sos/atrapado");
    await esperarPaginaAsentada(page);
    await expect(page.getByRole("region", { name: "Modo voz", exact: true })).toBeVisible();
    const caja = (await page.locator('main a[href^="tel:"]').first().boundingBox())!;
    expect(caja.y + caja.height).toBeLessThanOrEqual(568);
  });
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
    // Al cambiar el país de la pantalla, el panel (que ofrecía el 123) se cierra.
    await page.getByLabel("País para la pantalla sin conexión").selectOption("MX");
    await expect(panel).toHaveCount(0);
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
