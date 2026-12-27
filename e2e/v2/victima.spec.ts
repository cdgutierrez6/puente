import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expect123Visible, expectSinScrollHorizontal } from "../support/invariantes";
import { SELECTOR_UI_V2 } from "../support/ui-version";
import { DEPARTAMENTO, MUNICIPIO, elegirLugar, simularGeoColombia } from "../support/geo-ejemplo";

/**
 * Recorrido v2 de la persona afectada: el asistente de 6 pasos de /solicitar (T3.6). Es el
 * equivalente de `publico/victima.spec.ts` (que sigue cubriendo el formulario escrito de la v1).
 * Corre solo en el proyecto `v2` (servidor con PUENTE_UI=v2 y PUENTE_MODO=demo, que es el modo de
 * todas las corridas E2E).
 *
 * Qué defiende:
 *  - criterios del plan: axe sin violaciones serias en 320, 390 y 1280 px en CADA paso, y sin
 *    desborde horizontal en esos mismos anchos;
 *  - caso simple en 3 pantallas (lugar -> necesidad -> revisión) y sin teclear nada;
 *  - invariante 1 del juez: en demo NO se escribe nada (ni petición con efectos, ni almacenamiento
 *    del navegador, ni cookies propias) y la pantalla final lo dice;
 *  - invariante 2: con riesgo para la vida el 123 va por encima de todo y nada promete rescate;
 *  - invariante 3: ningún paso habla de patrocinio ni donaciones;
 *  - invariante 4: fuera de Colombia el número local va primero y el copy dice que NO se registró.
 *
 * Datos geográficos: `public/geo/` aún no tiene los JSON reales de Colombia (ver pendientes de
 * T3.3), así que el listado de departamentos y municipios se simula con un archivo de EJEMPLO en el
 * formato real de /api/geo. Se prueba NUESTRA pantalla, no el contenido del DANE; con listas de
 * menos de 50 filas el selector es el <select> nativo (el combobox lo cubren sus tests unitarios).
 */

const VISTAS = [
  { nombre: "320 px", ancho: 320, alto: 568 },
  { nombre: "390 px", ancho: 390, alto: 844 },
  { nombre: "1280 px", ancho: 1280, alto: 800 },
] as const;

/** Abre el asistente y comprueba que de verdad es la v2 (un servidor con la bandera equivocada pasaría en falso). */
async function abrirAsistente(page: Page): Promise<void> {
  await simularGeoColombia(page);
  await page.goto("/solicitar");
  await expect(page.locator(SELECTOR_UI_V2), "el servidor no está en PUENTE_UI=v2").toBeAttached();
  await expect(page.getByRole("heading", { level: 1, name: "Pedir ayuda" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "¿Dónde estás?" })).toBeVisible();
}

async function expectPaso(page: Page, titulo: string): Promise<void> {
  const h2 = page.getByRole("heading", { level: 2, name: titulo });
  await expect(h2).toBeVisible();
  // El foco pasa al título del paso: es lo que anuncia el lector de pantalla.
  await expect(h2).toBeFocused();
}

/** Peticiones con efectos o a /api distintas de la lectura pública de /api/geo: en demo no debe haber ninguna. */
function vigilarEscrituras(page: Page): () => string[] {
  const vistas: string[] = [];
  page.on("request", (req) => {
    const { pathname } = new URL(req.url());
    const esLecturaGeo = req.method() === "GET" && pathname.startsWith("/api/geo/");
    const esEscritura = !["GET", "HEAD", "OPTIONS"].includes(req.method());
    if (!esLecturaGeo && (esEscritura || pathname.startsWith("/api/"))) vistas.push(`${req.method()} ${req.url()}`);
  });
  return () => vistas;
}

for (const vista of VISTAS) {
  test(`${vista.nombre}: axe sin violaciones serias y sin desborde en cada paso`, async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: vista.ancho, height: vista.alto });
    await abrirAsistente(page);

    const revisar = async () => {
      await expectAccesible(page, info);
      await expectSinScrollHorizontal(page);
    };

    await revisar(); // paso 1
    await elegirLugar(page);
    await page.getByRole("button", { name: "Siguiente" }).click();
    await expectPaso(page, "¿Qué necesitas?");
    await revisar(); // paso 2

    await page.getByRole("button", { name: /^Agua/ }).click();
    await page.getByRole("button", { name: "Siguiente" }).click();
    await expectPaso(page, "¿Cuántas personas son?");
    await revisar(); // paso 3 (con 6 fichas de vulnerabilidad: el más ancho)

    // En demo el paso 4 (ubicación y teléfono) se salta: no se pide nada personal.
    await page.getByRole("button", { name: "Siguiente" }).click();
    await expectPaso(page, "Revisa y envía");
    await revisar(); // paso 5

    await page.getByRole("button", { name: "Enviar solicitud" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Así se vería tu solicitud" })).toBeVisible();
    await revisar(); // pantalla final de demo
  });
}

test("caso simple: lugar, necesidad y revisión en 3 pantallas, sin teclear y sin guardar nada (demo)", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const escrituras = vigilarEscrituras(page);
  await abrirAsistente(page);
  await expect123Visible(page);

  // Demo: aviso visible y sin campos de teléfono ni nombre.
  // El aviso se pliega en celular (resumen visible) y va entero en escritorio: el texto está dos veces en el DOM, solo una a la vista.
  await expect(page.getByText("Esto es una demostración: no escribas datos reales.").locator("visible=true")).toHaveCount(1);
  await expect(page.getByLabel(/Teléfono/)).toHaveCount(0);
  await expect(page.getByLabel(/Nombre/)).toHaveCount(0);

  // Pantalla 1: lugar. Colombia viene elegida; sin elegir municipio no se avanza y se explica por qué.
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Elige tu departamento y tu municipio de la lista." })).toBeVisible();
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();

  // Pantalla 2: necesidad. Sin elegir nada tampoco avanza.
  await expectPaso(page, "¿Qué necesitas?");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Elige al menos una cosa para poder seguir." })).toBeVisible();
  const agua = page.getByRole("button", { name: /^Agua/ });
  await agua.click();
  await expect(agua).toHaveAttribute("aria-pressed", "true");

  // Atajo del caso simple: salta personas y ubicación.
  await page.getByRole("button", { name: "Enviar ya con esto" }).click();

  // Pantalla 3: revisión con lo elegido.
  await expectPaso(page, "Revisa y envía");
  const resumen = page.getByRole("term").filter({ hasText: "Lugar" }).locator("xpath=..");
  await expect(resumen).toContainText(MUNICIPIO);
  await expect(page.getByText("Agua").first()).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0); // en demo no hay consentimiento que dar

  await page.getByRole("button", { name: "Enviar solicitud" }).click();

  // Pantalla final de demo: foco en el título, dice que no se guardó nada y mantiene el 123.
  const titulo = page.getByRole("heading", { level: 1, name: "Así se vería tu solicitud" });
  await expect(titulo).toBeFocused();
  await expect(page.getByText("No se guardó nada: en la demostración este asistente no crea ningún caso.")).toBeVisible();
  await expect(page.getByText("Nadie irá a ayudarte.")).toBeVisible();
  await expect123Visible(page);
  await expect(page.getByRole("link", { name: "Abrir mi seguimiento" })).toHaveCount(0);

  // Invariante 1 del juez: ni servidor ni navegador guardaron nada.
  expect(escrituras(), "peticiones con efectos o a /api (salvo /api/geo) en demo").toEqual([]);
  const almacenamiento = await page.evaluate(() => ({ local: localStorage.length, sesion: sessionStorage.length }));
  expect(almacenamiento).toEqual({ local: 0, sesion: 0 });
  const cookiesPropias = (await context.cookies()).filter((c) => !["puente_apariencia"].includes(c.name));
  expect(cookiesPropias.map((c) => c.name), "cookies creadas por el asistente en demo").toEqual([]);
});

test("recorrido completo con Atrás: conserva lo elegido y la ubicación no se pide en demo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirAsistente(page);
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: /^Comida/ }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();

  await expectPaso(page, "¿Cuántas personas son?");
  const mas = page.getByRole("button", { name: "Una persona más" });
  await mas.click();
  await mas.click();
  await expect(page.locator("output")).toHaveText("3");
  await page.getByRole("button", { name: /^Niños o bebés/ }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();

  // Demo: del paso 3 se va directo a la revisión; no aparece "Usar mi ubicación" ni teléfono.
  await expectPaso(page, "Revisa y envía");
  await expect(page.getByText("3 · niños o bebés")).toBeVisible();
  await expect(page.getByRole("button", { name: "Usar mi ubicación" })).toHaveCount(0);

  await page.getByRole("button", { name: "Atrás" }).click();
  await expectPaso(page, "¿Cuántas personas son?");
  await expect(page.locator("output")).toHaveText("3");
  await expect(page.getByRole("button", { name: /^Niños o bebés/ })).toHaveAttribute("aria-pressed", "true");
});

test("riesgo para la vida: el 123 aparece por encima de todo y no se promete rescate", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await abrirAsistente(page);
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: /^Rescate o búsqueda/ }).click();

  const aviso = page.getByText("Si hay peligro ahora");
  await expect(aviso).toBeVisible();
  await expect(page.getByText("Si hay peligro para la vida ahora, llama primero a la línea de emergencias.")).toBeVisible();
  await expect(page.locator('main a[href="tel:123"]').first()).toBeVisible();

  const cuerpo = (await page.locator("main").innerText()).toLowerCase();
  for (const prohibido of [/en camino/, /rescatarem/, /llegaremos/, /minutos/, /p[aá]nico/]) {
    expect(cuerpo, `texto prohibido en el asistente: ${prohibido}`).not.toMatch(prohibido);
  }
});

test("Do No Harm: ningún paso habla de patrocinio ni de donaciones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirAsistente(page);

  const textos: string[] = [await page.locator("main").innerText()];
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: /^Agua/ }).click();
  textos.push(await page.locator("main").innerText());
  await page.getByRole("button", { name: "Siguiente" }).click();
  textos.push(await page.locator("main").innerText());
  await page.getByRole("button", { name: "Siguiente" }).click();
  textos.push(await page.locator("main").innerText());
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Así se vería tu solicitud" })).toBeVisible();
  textos.push(await page.locator("main").innerText());

  for (const texto of textos) {
    for (const prohibido of [/patrocin/i, /donar|donaci/i, /sponsor/i, /apoya a puente/i]) {
      expect(texto, `texto de patrocinio dentro del asistente: ${prohibido}`).not.toMatch(prohibido);
    }
  }
  // Y el enlace de patrocinio tampoco está en el contenido del asistente (la barra/menú del shell queda fuera de <main>).
  await expect(page.locator("main a[href*='sponsors']")).toHaveCount(0);
});

test("fuera de Colombia: el número local primero, dice que NO se registró y no deja seguir ni envía nada", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const escrituras = vigilarEscrituras(page);
  await abrirAsistente(page);

  await page.getByLabel("País", { exact: true }).selectOption({ label: "Argentina" });

  const seccion = page.getByRole("region", { name: "Puente solo atiende solicitudes en Colombia" });
  await expect(seccion).toBeVisible();
  await expect(seccion.getByText("Puente no registró ninguna solicitud: aquí NO se crea ningún caso.")).toBeVisible();
  await expect(seccion.getByText(/Llama a la línea de emergencias de donde estás/)).toBeVisible();

  // El teléfono de emergencia va ANTES que el aviso de "no registrada" en el documento.
  const orden = await seccion.evaluate((el) => {
    const tel = el.querySelector('a[href^="tel:"]');
    const aviso = [...el.querySelectorAll("strong")].find((s) => /no registró ninguna solicitud/.test(s.textContent ?? ""));
    return {
      hayTel: !!tel,
      telAntes: !!tel && !!aviso && !!(tel.compareDocumentPosition(aviso) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
  expect(orden).toEqual({ hayTel: true, telAntes: true });

  // No hay camino para continuar: ni "Siguiente" ni envío.
  await expect(page.getByRole("button", { name: "Siguiente" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Enviar solicitud" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ver guía de recursos" })).toHaveAttribute("href", "/recursos?pais=AR");

  expect(escrituras(), "fuera de Colombia no se escribe nada").toEqual([]);
});

test('"Escribir en vez de elegir" abre el formulario escrito y se puede volver al asistente', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirAsistente(page);

  await page.getByRole("link", { name: "Escribir en vez de elegir" }).click();
  await expect(page).toHaveURL(/\/solicitar\?modo=escribir$/);
  await expect(page.locator("#texto")).toBeVisible();

  await page.getByRole("link", { name: "Volver a elegir con toques" }).click();
  await expect(page).toHaveURL(/\/solicitar$/);
  await expect(page.getByRole("heading", { level: 2, name: "¿Dónde estás?" })).toBeVisible();
});

test("si la lista de lugares no carga hay salida: reintentar y 'No encuentro mi lugar' sin perder el paso", async ({ page, vigilante }) => {
  vigilante.permitir5xx(/\/api\/geo\//);
  vigilante.permitirConsola(/503|Failed to load resource/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/\/api\/geo\/CO(\?.*)?$/, (ruta) =>
    ruta.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "caído (simulado)" }) }),
  );
  await page.goto("/solicitar");

  // El 503 es el comportamiento bajo prueba (lo simula este test), no un fallo del sitio.
  await expect(page.getByText("No se pudo cargar la lista. Revisa tu conexión.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect(page.getByLabel("Departamento", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Escribir en vez de elegir" })).toBeVisible();

  // Vuelve la señal: reintentar sirve la lista sin recargar la página.
  await simularGeoColombia(page);
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByLabel("Departamento", { exact: true }).locator("option", { hasText: DEPARTAMENTO })).toHaveCount(1);
});

test("Atrás y Adelante del navegador: cambian de paso, muestran el título y conservan lo elegido", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirAsistente(page);
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: /^Agua/ }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expectPaso(page, "¿Cuántas personas son?");

  await page.goBack();
  await expectPaso(page, "¿Qué necesitas?");
  await expect(page.getByRole("heading", { level: 2, name: "¿Qué necesitas?" })).toBeInViewport();
  await expect(page.getByRole("button", { name: /^Agua/ })).toHaveAttribute("aria-pressed", "true");
  await page.goForward();
  await expectPaso(page, "¿Cuántas personas son?");
});

test("fuera de Colombia, Adelante no abre los pasos bloqueados", async ({ page }) => {
  await abrirAsistente(page);
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expectPaso(page, "¿Qué necesitas?");
  await page.goBack();
  await page.getByLabel("País", { exact: true }).selectOption({ label: "México" });
  await page.goForward();
  await expect(page.getByRole("heading", { level: 2, name: "¿Dónde estás?" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "¿Qué necesitas?" })).toHaveCount(0);
});

test("tras recargar a mitad, el «Atrás» de la pantalla vuelve al paso anterior", async ({ page }) => {
  await abrirAsistente(page);
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: /^Agua/ }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expectPaso(page, "¿Cuántas personas son?");

  await page.reload();
  await expect(page.getByRole("heading", { level: 2, name: "¿Dónde estás?" })).toBeVisible();
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expectPaso(page, "¿Qué necesitas?");
  await page.getByRole("button", { name: "Atrás" }).click();
  await expectPaso(page, "¿Dónde estás?");
});

test("con la confirmación a la vista, un solo Atrás sale del asistente", async ({ page }) => {
  await page.goto("/sos");
  await abrirAsistente(page);
  await elegirLugar(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: /^Agua/ }).click();
  await page.getByRole("button", { name: "Enviar ya con esto" }).click();
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Así se vería tu solicitud" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/sos$/);
});
