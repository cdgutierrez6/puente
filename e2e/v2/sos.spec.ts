import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { ESPERA_MENSAJE_GPS_FALLIDO_MS, esperarPaginaAsentada, irA } from "../support/navegacion";

/**
 * /sos nivel 0 (T5.5). Sirve para CUALQUIER proyecto de navegador móvil: el mismo archivo se corre
 * en Chromium y en WebKit (Safari iOS), que es donde la geolocalización y `tel:` se comportan
 * distinto. Qué navegador usa lo decide el proyecto de playwright.config.ts, no este archivo
 * (cambiar `defaultBrowserType` dentro de un spec no está permitido); ver "pendientes" de T5.5.
 *
 * Qué defiende (invariantes del juez):
 *  - el número local de emergencia es lo primero que se puede tocar, a 320 px y en horizontal;
 *  - /sos nunca escribe nada (ni petición con efectos, ni almacenamiento del navegador);
 *  - sin ubicación (permiso denegado, GPS caído, sin internet) la persona sigue pudiendo llamar y avisar;
 *  - nada promete rescate/tiempos, ni habla de patrocinio o "botón de pánico";
 *  - fuera de Colombia el copy dice que NO se registró nada.
 *
 * La geolocalización se simula reemplazando `navigator.geolocation` antes de que cargue la página:
 * es lo único determinista entre motores (los permisos reales de Chromium y WebKit se conceden de
 * formas distintas). Se prueba NUESTRO manejo de cada respuesta, no el GPS del teléfono.
 */

test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

const CODIGO_PLUS = /[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{2,}/;

type Respuesta = "permiso-denegado" | "no-disponible" | "ok";

/** Sustituye `navigator.geolocation` por una respuesta fija. Códigos W3C: 1 = permiso, 2 = no disponible. */
async function simularUbicacion(page: Page, respuesta: Respuesta): Promise<void> {
  await page.addInitScript((r: Respuesta) => {
    const falso = {
      watchPosition(ok: (p: unknown) => void, fallo: (e: { code: number; message: string }) => void) {
        setTimeout(() => {
          if (r === "ok") {
            ok({ coords: { latitude: 4.711, longitude: -74.0721, accuracy: 20 }, timestamp: Date.now() });
          } else {
            fallo({ code: r === "permiso-denegado" ? 1 : 2, message: r });
          }
        }, 50);
        return 1;
      },
      clearWatch() {},
      getCurrentPosition() {},
    };
    Object.defineProperty(navigator, "geolocation", { value: falso, configurable: true });
  }, respuesta);
}

/** Registra toda petición con efectos (no GET/HEAD) y todo `fetch`/XHR a /api: /sos no debe hacer ninguna. */
function vigilarEscrituras(page: Page): () => string[] {
  const vistas: string[] = [];
  page.on("request", (req) => {
    const esEscritura = !["GET", "HEAD", "OPTIONS"].includes(req.method());
    const esApi = new URL(req.url()).pathname.startsWith("/api/");
    if (esEscritura || esApi) vistas.push(`${req.method()} ${req.url()}`);
  });
  return () => vistas;
}

/** Orden de aparición en el documento del primer enlace `tel:` y del botón de buscar ubicación. */
async function ordenEnDocumento(page: Page): Promise<{ primerTel: string | null; llamadaAntesDeUbicacion: boolean }> {
  return page.evaluate(() => {
    const tel = document.querySelector<HTMLAnchorElement>('a[href^="tel:"]');
    const buscar = [...document.querySelectorAll("button")].find((b) => /Buscar mi ubicación/.test(b.textContent ?? ""));
    const antes = !!tel && !!buscar && !!(tel.compareDocumentPosition(buscar) & Node.DOCUMENT_POSITION_FOLLOWING);
    return { primerTel: tel?.getAttribute("href") ?? null, llamadaAntesDeUbicacion: antes };
  });
}

test("el 123 es lo primero que se toca, antes de buscar ubicación, y se ve sin desplazarse a 320 px", async ({ page }) => {
  await irA(page, "/sos");
  const orden = await ordenEnDocumento(page);
  expect(orden.primerTel).toBe("tel:123");
  expect(orden.llamadaAntesDeUbicacion).toBe(true);

  const llamar = page.getByRole("link", { name: "Llamar al 123" }).first();
  await expect(llamar).toBeInViewport();
  const caja = await llamar.boundingBox();
  expect(caja?.height, "objetivo táctil mínimo de 44 px").toBeGreaterThanOrEqual(44);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
});

test("320 px y horizontal: sin desplazamiento lateral y el 123 visible", async ({ page }) => {
  for (const tamano of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(tamano);
    await irA(page, "/sos");
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(desborde, `desborde horizontal a ${tamano.width}x${tamano.height}`).toBeLessThanOrEqual(0);
    await expect(page.getByRole("link", { name: "Llamar al 123" }).first()).toBeInViewport();
  }
});

test("axe sin violaciones serias a 320 px: página, y con el mensaje de ubicación fallida abierto", async ({ page }, info) => {
  await simularUbicacion(page, "permiso-denegado");
  await irA(page, "/sos");
  await expectAccesible(page, info);

  await page.getByRole("button", { name: "Buscar mi ubicación" }).click();
  await expect(page.getByText("No diste permiso de ubicación.")).toBeVisible();
  await expectAccesible(page, info);
});

test("permiso de ubicación denegado: se explica, no bloquea llamar ni avisar, y el mensaje dice que no hubo ubicación", async ({ page }) => {
  await simularUbicacion(page, "permiso-denegado");
  await irA(page, "/sos");
  await page.getByRole("button", { name: "Buscar mi ubicación" }).click();

  await expect(page.getByText("No diste permiso de ubicación.")).toBeVisible();
  await expect(page.getByText(/Aun así puedes avisar a alguien/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Llamar al 123" }).first()).toBeVisible();
  // Sin ubicación no hay código que mostrar.
  await expect(page.getByText(CODIGO_PLUS)).toHaveCount(0);

  const sms = await page.getByRole("link", { name: "Enviar por mensaje de texto" }).getAttribute("href");
  const texto = decodeURIComponent(sms ?? "");
  expect(texto).toContain("No pude obtener mi ubicación");
  expect(texto).toContain("123");
});

test("modo avión: la página ya cargada sigue sirviendo para llamar y avisar; la ubicación fallida no la rompe", async ({ page, context }) => {
  await simularUbicacion(page, "no-disponible");
  await irA(page, "/sos");
  await esperarPaginaAsentada(page);
  await context.setOffline(true);

  // Llamar y los enlaces de aviso no dependen de la red: son enlaces del teléfono.
  await expect(page.getByRole("link", { name: "Llamar al 123" }).first()).toHaveAttribute("href", "tel:123");
  await page.getByRole("button", { name: "Buscar mi ubicación" }).click();
  await expect(page.getByText(/no pudo darnos tu ubicación/)).toBeVisible({ timeout: ESPERA_MENSAJE_GPS_FALLIDO_MS });
  await expect(page.getByRole("link", { name: "Enviar por mensaje de texto" })).toHaveAttribute("href", /^sms:/);
  await expect(page.getByRole("link", { name: "Enviar por WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\//);
  await expect(page.getByRole("link", { name: "Llamar al 123" }).first()).toBeVisible();

  // Al volver la señal, la misma pantalla se puede reintentar sin recargar.
  await context.setOffline(false);
});

test("con ubicación: muestra el código, lo mete en el mensaje y no manda nada al servidor ni guarda nada", async ({ page, context }) => {
  await simularUbicacion(page, "ok");
  const escrituras = vigilarEscrituras(page);
  await irA(page, "/sos");
  await page.getByRole("button", { name: "Buscar mi ubicación" }).click();

  const codigo = page.getByText(CODIGO_PLUS);
  await expect(codigo).toBeVisible();
  const visible = (await codigo.textContent()) ?? "";
  const sms = decodeURIComponent((await page.getByRole("link", { name: "Enviar por mensaje de texto" }).getAttribute("href")) ?? "");
  expect(sms).toContain(visible.trim());

  // Invariante 1 del juez: /sos no persiste nada (servidor ni navegador) en ningún modo.
  expect(escrituras(), "peticiones con efectos o a /api desde /sos").toEqual([]);
  const almacenamiento = await page.evaluate(() => ({ local: localStorage.length, sesion: sessionStorage.length }));
  expect(almacenamiento).toEqual({ local: 0, sesion: 0 });
  const cookiesPropias = (await context.cookies()).filter((c) => !["puente_apariencia"].includes(c.name));
  expect(cookiesPropias.map((c) => c.name), "cookies creadas por /sos").toEqual([]);
});

test("Do No Harm: no promete rescate ni tiempos, no habla de patrocinio y no usa 'pánico'", async ({ page }) => {
  await irA(page, "/sos");
  const cuerpo = (await page.locator("main").innerText()).toLowerCase();
  for (const prohibido of [/en camino/, /rescat/, /llegaremos/, /minutos/, /p[aá]nico/, /patrocin/, /donar|donaci/, /sponsor/]) {
    expect(cuerpo, `texto prohibido en /sos: ${prohibido}`).not.toMatch(prohibido);
  }
  expect(cuerpo).toContain("no reemplaza la línea de emergencias");
  expect(cuerpo).toContain("no puede asegurar que alguien te responda");
});

/** Todos los href tel: de la página, en orden de documento. */
async function enlacesTel(page: Page): Promise<string[]> {
  return page.locator('a[href^="tel:"]').evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
}

test("fuera de Colombia: barra superior, barra inferior y aviso DEMO ofrecen 112/911 y NINGÚN tel:123", async ({ page }) => {
  await irA(page, "/sos?pais=ZZ");
  const enlaces = await enlacesTel(page);
  expect(enlaces.length, "la página debe ofrecer al menos una línea de emergencia").toBeGreaterThan(0);
  expect(enlaces, "fuera de Colombia el 123 no es el número local: en ninguna parte de la página").not.toContain("tel:123");
  // La banda de seguridad (barra superior) es la primera superficie que ve la persona.
  const banda = page.getByRole("region", { name: "Aviso de seguridad" }).getByRole("link").first();
  await expect(banda).toHaveAttribute("href", /^tel:(112|911)$/);
  await expect(banda).toHaveText(/Llama al (112|911)/);
});

test("el mismo invariante sin JavaScript: el HTML inicial ya trae el número local, no el 123", async ({ browser, baseURL }) => {
  // Sin JS no corre ningún hook: lo que se ve es lo que el servidor escribió. Si el número por país
  // dependiera solo del cliente, aquí aparecería el 123 (o nada) hasta que hidratara.
  const contexto = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const sinJs = await contexto.newPage();
    await sinJs.goto("/sos?pais=ZZ");
    const enlaces = await enlacesTel(sinJs);
    expect(enlaces.length).toBeGreaterThan(0);
    expect(enlaces).not.toContain("tel:123");
  } finally {
    await contexto.close();
  }
});

test("fuera de Colombia: el número local primero y se dice que NO se registró ninguna solicitud", async ({ page }) => {
  await irA(page, "/sos?pais=ZZ");
  const orden = await ordenEnDocumento(page);
  expect(orden.primerTel, "sin certeza no se inventa un número local: 112 o 911").toMatch(/^tel:(112|911)$/);

  await page.getByText("Estoy fuera de Colombia").click();
  await expect(page.getByText("Puente no registró ninguna solicitud")).toBeVisible();
  await expect(page.getByText("Puente solo atiende solicitudes en Colombia")).toBeVisible();
});
