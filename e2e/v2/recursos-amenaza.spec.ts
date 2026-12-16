import { AMENAZAS_VISIBLES, NOMBRE_DE_AMENAZA, rutaDeGuia } from "../../src/components/guias/amenazas-visibles";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { irA } from "../support/navegacion";

/**
 * /recursos por amenaza (T10.15): el selector "¿Qué está pasando?" y cada /recursos/[amenaza].
 * La lista de amenazas sale de `amenazas-visibles.ts` (una sola fuente de verdad): al añadir una
 * amenaza al catálogo, este spec la recorre sin tocarlo.
 *
 * NO VERIFICADO al escribirlo: necesita BD + `next build` (sin Docker en la máquina del autor).
 * Se verifica en CI.
 *
 * Qué defiende (criterios de T10.15 y DO NO HARM):
 *  - el contenido de sismo que ya existía en /recursos sigue ahí (solo se añade, nunca se quita);
 *  - el 123 va ANTES que cualquier consejo en cada guía;
 *  - una guía SIN consejos firmados dice "Pendiente de revisión por un experto" y enlaza a la
 *    autoridad; una guía CON consejos los muestra TODOS con fuente (nunca un consejo sin fuente);
 *  - la página dice que es un apoyo y no la herramienta principal si hay peligro;
 *  - el tsunami pide el departamento y nunca promete tiempos de llegada;
 *  - axe sin violaciones serias en 320, 390 y 1280 px, en claro y oscuro.
 */

const VISTAS = [
  { ancho: 320, alto: 568 },
  { ancho: 390, alto: 844 },
  { ancho: 1280, alto: 800 },
] as const;
const TEMAS = ["claro", "oscuro"] as const;

const PROMESAS_PROHIBIDAS = [/en camino/i, /llegaremos/i, /\bte rescat/i, /patrocin|sponsor|donaci/i] as const;

test("/recursos conserva sus líneas de emergencia y la guía de sismo, y ofrece una entrada por cada amenaza", async ({ page }) => {
  await irA(page, "/recursos");
  await expect(page.getByRole("heading", { level: 1, name: "Recursos y emergencias" })).toBeVisible();
  await expect(page.locator('main a[href="tel:123"]').first()).toBeVisible();

  const selector = page.getByRole("region", { name: "¿Qué está pasando?" });
  for (const id of AMENAZAS_VISIBLES) {
    await expect(selector.getByRole("link", { name: NOMBRE_DE_AMENAZA[id], exact: true }), `falta la entrada de ${id}`).toHaveAttribute(
      "href",
      rutaDeGuia(id),
    );
  }
});

for (const id of AMENAZAS_VISIBLES) {
  test(`${rutaDeGuia(id)}: el 123 va primero, y o está pendiente con enlace a la autoridad o cada consejo trae su fuente`, async ({ page }) => {
    await irA(page, rutaDeGuia(id));
    await expect(page.getByRole("heading", { level: 1, name: NOMBRE_DE_AMENAZA[id] })).toBeVisible();

    // Orden: el primer enlace tel: de main está antes que cualquier consejo o aviso de revisión.
    const orden = await page.evaluate(() => {
      const tel = document.querySelector('main a[href^="tel:"]');
      const resto = [...document.querySelectorAll("main h2, main li")];
      return { hayTel: !!tel, despues: resto.filter((el) => tel && !(tel.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)).length };
    });
    expect(orden.hayTel, "el número local de emergencia debe estar en la guía").toBe(true);
    expect(orden.despues, "hay consejos o títulos ANTES del número de emergencia").toBe(0);

    const principal = page.locator("main");
    await expect(principal).toContainText("no dependas de esta página");

    const pendiente = await page.getByText("Pendiente de revisión por un experto").count();
    if (pendiente > 0) {
      // Sin firma de experto no se renderiza ningún consejo: solo el aviso y la autoridad.
      await expect(principal.locator("li").filter({ hasText: "Fuente:" })).toHaveCount(0);
      // El enlace a la autoridad es lo único que se ofrece en lugar del consejo. Única excepción
      // declarada: INCENDIO (urbano), cuyo catálogo no trae fuente oficial verificada; la página lo
      // dice en voz alta en vez de inventar una URL (mismo contrato que guias.test.ts).
      if (id === "INCENDIO") {
        await expect(principal).toContainText("No tenemos una página oficial confirmada");
      } else {
        await expect(principal.locator('a:not([href^="tel:"]):not([href^="/"])').first(), "falta el enlace a la autoridad").toBeVisible();
      }
    } else {
      const consejos = principal.locator("li").filter({ hasText: "Fuente:" });
      expect(await consejos.count(), "una guía sin aviso de pendiente debe mostrar al menos un consejo con fuente").toBeGreaterThan(0);
      const sinFuente = await principal.locator("section ul > li").evaluateAll((els) => els.filter((el) => !/Fuente:/.test(el.textContent ?? "")).length);
      expect(sinFuente, "consejos mostrados SIN fuente").toBe(0);
    }

    const cuerpo = await principal.innerText();
    for (const prohibido of PROMESAS_PROHIBIDAS) {
      expect(cuerpo, `promesa prohibida en ${id}: ${prohibido}`).not.toMatch(prohibido);
    }
  });
}

test("una amenaza que no existe responde 404 y no inventa una guía", async ({ page, vigilante }) => {
  // El 404 ES la respuesta esperada: Chromium lo registra como console.error del recurso navegado.
  vigilante.permitirConsola(/status of 404/);
  const respuesta = await page.goto("/recursos/amenaza-inexistente");
  expect(respuesta?.status()).toBe(404);
});

test("tsunami: pide el departamento, solo ofrece la costa del Pacífico y no promete tiempos", async ({ page }) => {
  await irA(page, "/recursos/tsunami");
  const selector = page.getByLabel("¿En qué departamento estás?");
  await expect(selector).toBeVisible();
  const opciones = await selector.locator("option").allTextContents();
  expect(opciones.slice(1).sort()).toEqual(["Cauca", "Chocó", "Nariño", "Valle del Cauca"]);
  await expect(page.getByText(/solo en la costa del Pacífico colombiano/)).toBeVisible();
  expect(await page.locator("main").innerText()).not.toMatch(/\b\d+\s*minutos?\b/i);

  await selector.selectOption({ label: "Nariño" });
  await page.getByRole("button", { name: "Ver la guía" }).click();
  await expect(page).toHaveURL(/region=52/);
});

test("un departamento fuera de la lista se ignora (no abre una guía regional inventada)", async ({ page }) => {
  await irA(page, "/recursos/tsunami?region=11");
  await expect(page.getByLabel("¿En qué departamento estás?")).toHaveValue("");
});

test("los consejos de otro país se rotulan como 'no es oficial de tu país'", async ({ page }) => {
  // Hoy ningún consejo global se muestra si no hay firma; si alguno aparece, debe llevar el aviso.
  for (const id of AMENAZAS_VISIBLES) {
    await irA(page, rutaDeGuia(id));
    const cuerpo = await page.locator("main").innerText();
    if (/IFRC|Federación Internacional/i.test(cuerpo)) {
      expect(cuerpo, `${id} muestra un consejo global sin rotularlo`).toMatch(/no es oficial de tu pa[ií]s/i);
    }
  }
});

test.describe("320 px", () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

  test("sin desborde lateral en /recursos y en todas las guías; 123 visible sin desplazarse en las guías", async ({ page }) => {
    await irA(page, "/recursos");
    await expectSinScrollHorizontal(page);
    for (const id of AMENAZAS_VISIBLES) {
      await irA(page, rutaDeGuia(id));
      await expectSinScrollHorizontal(page);
      await expect(page.locator('main a[href^="tel:"]').first(), `${id}: el 123 no cabe en la primera pantalla`).toBeInViewport();
    }
  });
});

test("modo avión: una guía ya abierta sigue legible y con el número de emergencia", async ({ page, context, vigilante }) => {
  // Sin red, Chromium reporta como console.error los recursos que no cargan (prefetch RSC, fuentes).
  // Se permite SOLO ese mensaje de red; las excepciones de JS (pageerror) siguen vigiladas.
  vigilante.permitirConsola(/ERR_INTERNET_DISCONNECTED/);
  await irA(page, rutaDeGuia("SISMO"));
  await context.setOffline(true);
  await expect(page.locator('main a[href^="tel:"]').first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await context.setOffline(false);
});

for (const vista of VISTAS) {
  for (const tema of TEMAS) {
    test(`axe sin violaciones serias: ${vista.ancho} px, tema ${tema}`, async ({ page, context, baseURL }, info) => {
      await page.setViewportSize({ width: vista.ancho, height: vista.alto });
      await context.addCookies([{ name: "puente_apariencia", value: tema, url: baseURL ?? "http://127.0.0.1:3100" }]);
      for (const ruta of ["/recursos", rutaDeGuia("SISMO"), rutaDeGuia("TSUNAMI"), rutaDeGuia("INUNDACION")]) {
        await irA(page, ruta);
        await expectAccesible(page, info);
      }
    });
  }
}
