import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { ESPERA_MENSAJE_GPS_FALLIDO_MS, esperarPaginaAsentada, irA } from "../support/navegacion";
import { BOTON_DICTAR, BOTON_ENVIAR_UBICACION, TITULO_A2, TITULO_A4 } from "../../src/components/sos-atrapado/textos";

/**
 * Modo "estoy atrapado/a" (T10.10): /sos, /sos/atrapado, /sos/atrapado/ubicacion y /dictar.
 * Mismo archivo para el proyecto `v2` (Chromium de escritorio) y los móviles (iPhone 13 WebKit,
 * Pixel 7 Chromium); qué navegador corre lo decide playwright.config.ts.
 *
 * NO VERIFICADO al escribirlo: necesita BD + `next build` (sin Docker en la máquina del autor).
 * Se verifica en CI.
 *
 * Qué defiende (invariantes del juez y criterios de T10.10):
 *  - el primer elemento enfocable DENTRO de <main> es el enlace tel: (DNH-A1) y el botón de llamar
 *    mide >= 80 px; el resto de botones principales >= 44 px, a 320 px y sin desplazarse;
 *  - cero peticiones con efectos, cero /api y cero recursos de terceros; nada en el almacenamiento;
 *  - permiso de ubicación denegado y modo avión: la persona sigue pudiendo llamar y avisar;
 *  - nada promete rescate, tiempos ni "ayuda en camino", ninguna pantalla dice "Enviado" ni habla
 *    de patrocinio; se dice que la página es un apoyo y no la herramienta principal;
 *  - axe sin violaciones serias en 320, 390 y 1280 px, en tema claro y oscuro.
 */

const VISTAS = [
  { ancho: 320, alto: 568 },
  { ancho: 390, alto: 844 },
  { ancho: 1280, alto: 800 },
] as const;
const TEMAS = ["claro", "oscuro"] as const;
const PAGINAS = ["/sos/atrapado", "/sos/atrapado/ubicacion", "/sos/atrapado/dictar"] as const;

type RespuestaGps = "permiso-denegado" | "no-disponible" | "ok";

/** Sustituye `navigator.geolocation` por una respuesta fija (W3C: 1 = permiso, 2 = no disponible). */
async function simularUbicacion(page: Page, respuesta: RespuestaGps): Promise<void> {
  await page.addInitScript((r: RespuestaGps) => {
    const falso = {
      watchPosition(ok: (p: unknown) => void, fallo: (e: { code: number; message: string }) => void) {
        setTimeout(() => {
          if (r === "ok") ok({ coords: { latitude: 4.711, longitude: -74.0721, accuracy: 20 }, timestamp: Date.now() });
          else fallo({ code: r === "permiso-denegado" ? 1 : 2, message: r });
        }, 50);
        return 1;
      },
      clearWatch() {},
      getCurrentPosition() {},
    };
    Object.defineProperty(navigator, "geolocation", { value: falso, configurable: true });
  }, respuesta);
}

/** Escrituras, /api y terceros: /sos/** no debe provocar ninguna. Las lecturas GET del propio sitio son navegación normal. */
function vigilarRed(page: Page, origenPropio: string): () => string[] {
  const vistas: string[] = [];
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.protocol === "data:" || url.protocol === "blob:") return;
    const esEscritura = !["GET", "HEAD", "OPTIONS"].includes(req.method());
    const esApi = url.pathname.startsWith("/api/");
    const esTercero = url.origin !== origenPropio;
    if (esEscritura || esApi || esTercero) vistas.push(`${req.method()} ${req.url()}`);
  });
  return () => vistas;
}

test.describe("orden, tamaños y red (320 x 568)", () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

  test("lo primero que se enfoca en <main> es el tel: y mide >= 80 px; los otros botones >= 44 px y se ven sin desplazarse", async ({ page }) => {
    for (const ruta of ["/sos/atrapado", "/sos/atrapado/ubicacion", "/sos/atrapado/dictar"]) {
      await irA(page, ruta);
      const primero = await page.evaluate(() => {
        const candidato = document.querySelector<HTMLElement>(
          'main a[href], main button:not([disabled]), main input:not([disabled]), main select, main textarea, main [tabindex]:not([tabindex="-1"])',
        );
        return candidato?.getAttribute("href") ?? candidato?.tagName ?? null;
      });
      expect(primero, `primer elemento enfocable de ${ruta}`).toMatch(/^tel:/);
    }

    await irA(page, "/sos/atrapado");
    const llamar = page.getByRole("link", { name: /^Llamar al / }).first();
    await expect(llamar).toBeInViewport();
    expect((await llamar.boundingBox())?.height, "el botón de llamar debe medir >= 80 px").toBeGreaterThanOrEqual(80);
    for (const nombre of ["Enviar mi ubicación por mensaje", "Mostrar mi ubicación en letra grande"]) {
      const boton = page.getByRole("link", { name: nombre });
      await expect(boton, `${nombre} debe verse sin desplazarse`).toBeInViewport();
      expect((await boton.boundingBox())?.height, `${nombre}: objetivo táctil >= 44 px`).toBeGreaterThanOrEqual(44);
    }
  });

  test("320 px y horizontal: sin desplazamiento lateral en las tres pantallas", async ({ page }) => {
    for (const tamano of [
      { width: 320, height: 568 },
      { width: 568, height: 320 },
    ]) {
      await page.setViewportSize(tamano);
      for (const ruta of PAGINAS) {
        await irA(page, ruta);
        await expectSinScrollHorizontal(page);
        await expect(page.getByRole("link", { name: /^Llamar al / }).first()).toBeVisible();
      }
    }
  });
});

test("el primer enfoque del teclado es 'Saltar al contenido' (el tel: es lo primero DENTRO de main, ver arriba)", async ({ page }) => {
  await irA(page, "/sos/atrapado");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
});

for (const ruta of PAGINAS) {
  test(`${ruta}: no escribe ni llama a /api ni a terceros y no guarda nada`, async ({ page, context, baseURL }) => {
    const hallazgos = vigilarRed(page, new URL(baseURL ?? "http://127.0.0.1").origin);
    await simularUbicacion(page, "ok");
    await irA(page, ruta);
    if (ruta.endsWith("/ubicacion")) {
      await page.getByRole("button", { name: "Buscar mi ubicación" }).click();
      // El mismo título está también en un h2 solo para lectores de pantalla: se mira el del resultado.
      await expect(page.getByRole("status").getByText("Tu código de ubicación")).toBeVisible();
    }
    expect(hallazgos(), `peticiones de ${ruta}`).toEqual([]);
    const almacenamiento = await page.evaluate(() => ({ local: localStorage.length, sesion: sessionStorage.length }));
    expect(almacenamiento, "almacenamiento del navegador").toEqual({ local: 0, sesion: 0 });
    const cookiesPropias = (await context.cookies()).filter((c) => c.name !== "puente_apariencia");
    expect(cookiesPropias.map((c) => c.name), "cookies creadas por la pantalla").toEqual([]);
  });

  test(`${ruta}: no promete rescate ni tiempos, no dice "Enviado" y no habla de patrocinio`, async ({ page }) => {
    await irA(page, ruta);
    const cuerpo = await page.locator("main").innerText();
    for (const prohibido of [/en camino/i, /rescat/i, /llegaremos/i, /\bminutos\b/i, /p[aá]nico/i, /patrocin/i, /donar|donaci/i, /sponsor/i, /\bEnviado\b/]) {
      expect(cuerpo, `texto prohibido en ${ruta}: ${prohibido}`).not.toMatch(prohibido);
    }
  });
}

test("/sos/atrapado dice que la página es un apoyo y no la herramienta principal, y que no se guarda nada", async ({ page }) => {
  await irA(page, "/sos/atrapado");
  const cuerpo = (await page.locator("main").innerText()).toLowerCase();
  expect(cuerpo).toContain("no tu herramienta principal");
  expect(cuerpo).toContain("no reemplaza la línea de emergencias");
  expect(cuerpo).toContain("no puede asegurar que alguien te responda");
});

test("permiso de ubicación denegado: se explica, y se puede llamar y avisar escribiendo dónde estás", async ({ page }) => {
  await simularUbicacion(page, "permiso-denegado");
  await irA(page, "/sos/atrapado/ubicacion");
  await page.getByRole("button", { name: "Buscar mi ubicación" }).click();
  await expect(page.getByText("No diste permiso de ubicación.")).toBeVisible();
  await expect(page.getByText(/Aun así puedes avisar/)).toBeVisible();
  await expect(page.getByRole("link", { name: /^Llamar al / }).first()).toBeVisible();
  await expect(page.getByText(/[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{2,}/)).toHaveCount(0);
});

test("modo avión: con la pantalla ya abierta, la llamada sigue y la ubicación fallida no la rompe", async ({ page, context }) => {
  await simularUbicacion(page, "no-disponible");
  await irA(page, "/sos/atrapado/ubicacion");
  await esperarPaginaAsentada(page);
  await context.setOffline(true);
  await expect(page.getByRole("link", { name: /^Llamar al / }).first()).toHaveAttribute("href", /^tel:/);
  await page.getByRole("button", { name: "Buscar mi ubicación" }).click();
  await expect(page.getByText(/no pudo darnos tu ubicación/)).toBeVisible({ timeout: ESPERA_MENSAJE_GPS_FALLIDO_MS });
  await expect(page.getByRole("link", { name: /^Llamar al / }).first()).toBeVisible();
  await context.setOffline(false);
});

test("fuera de Colombia: el número local primero y se dice que NO se registró nada", async ({ page }) => {
  await irA(page, "/sos/atrapado?pais=ZZ");
  const primero = await page.locator('main a[href^="tel:"]').first().getAttribute("href");
  expect(primero, "sin certeza no se inventa un número: 112 o 911").toMatch(/^tel:(112|911)$/);
  await expect(page.getByText(/no registr/i).first()).toBeVisible();
});

for (const vista of VISTAS) {
  for (const tema of TEMAS) {
    test(`axe sin violaciones serias: ${vista.ancho} px, tema ${tema}`, async ({ page, context, baseURL }, info) => {
      await page.setViewportSize({ width: vista.ancho, height: vista.alto });
      await context.addCookies([{ name: "puente_apariencia", value: tema, url: baseURL ?? "http://127.0.0.1:3100" }]);
      for (const ruta of PAGINAS) {
        await irA(page, ruta);
        await expectAccesible(page, info);
        await expectSinScrollHorizontal(page);
      }
    });
  }
}

test("sin señal: 'enviar mi ubicación' y 'letra grande' se abren en la misma página", async ({ page, context }) => {
  await simularUbicacion(page, "ok");
  await irA(page, "/sos/atrapado");
  await esperarPaginaAsentada(page);
  await context.setOffline(true);

  await page.getByRole("link", { name: BOTON_ENVIAR_UBICACION }).click();
  await expect(page.getByRole("heading", { level: 2, name: TITULO_A2 })).toBeFocused();
  await page.getByRole("link", { name: BOTON_DICTAR }).first().click();
  await expect(page.getByRole("heading", { level: 2, name: TITULO_A4 })).toBeFocused();
  await expect(page).toHaveURL(/\/sos\/atrapado$/);
  await context.setOffline(false);
});

