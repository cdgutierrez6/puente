import { expect, test } from "../support/fixtures";
import { irA } from "../support/navegacion";
import type { Page } from "@playwright/test";

/**
 * El shell (barra roja, aviso DEMO, pestaña "Llamar") debe seguir el país que elige el asistente de
 * /solicitar. Este spec existe porque los tests unitarios NO vieron el defecto: la URL sí cambiaba a
 * `?pais=MX` (replaceState), pero `useSearchParams()` del shell no se enteraba y el 123 seguía
 * ofreciéndose con México elegido. Solo un navegador real ve eso. Corre en `v2` y en `v2-pixel-7`.
 *
 * Las aserciones usan el DOM completo (`a[href^="tel:"]`) y no la visibilidad: en escritorio la
 * barra inferior está oculta por CSS (`md:hidden`) pero su enlace existe y también debe ser correcto.
 */
const ENLACES_GLOBALES = [
  (p: Page) => p.getByRole("region", { name: "Aviso de seguridad" }).locator('a[href^="tel:"]'),
  (p: Page) => p.getByRole("region", { name: "Aviso: proyecto sin datos reales" }).locator('a[href^="tel:"]'),
  // CSS y no getByRole: en escritorio la barra tiene `display:none` y el árbol de accesibilidad la omite.
  (p: Page) => p.locator('nav[aria-label="Acciones rápidas"] a[href^="tel:"]'),
];

/** href de cada enlace global (barra roja, aviso DEMO, pestaña "Llamar"). */
async function hrefsGlobales(page: Page): Promise<string[]> {
  const hrefs: string[] = [];
  for (const enlace of ENLACES_GLOBALES) {
    for (const el of await enlace(page).all()) hrefs.push((await el.getAttribute("href")) ?? "");
  }
  return hrefs;
}

async function esperarTodosEn(page: Page, numero: string) {
  // Sin número confirmado por una persona (México: 911, leído de fuente oficial) el shell ofrece el
  // local y el de respaldo (112); en Colombia, solo el 123.
  const permitidos = numero === "123" ? ["tel:123"] : ["tel:112", "tel:911"];
  await expect.poll(() => hrefsGlobales(page), { message: `todos los enlaces globales en tel:${numero}` }).toEqual(
    expect.arrayContaining([`tel:${numero}`]),
  );
  await expect
    .poll(async () => (await hrefsGlobales(page)).every((h) => permitidos.includes(h)), {
      message: `ningún enlace global distinto de los números de ${numero}`,
    })
    .toBe(true);
}

const elegirPais = (page: Page, nombre: string) => page.getByLabel("País", { exact: true }).selectOption({ label: nombre });

test.describe("el shell sigue el país del asistente de /solicitar", () => {
  test("México quita el 123 de todo enlace global; volver a Colombia lo restituye", async ({ page }) => {
    await irA(page, "/solicitar");

    // Punto de partida: las tres superficies existen y ofrecen el 123 (si faltara una, el resto del test no probaría nada).
    for (const enlace of ENLACES_GLOBALES) await expect(enlace(page)).toHaveCount(1);
    await esperarTodosEn(page, "123");

    await elegirPais(page, "México");
    await expect(page).toHaveURL(/[?&]pais=MX\b/);
    // Sin recargar: es lo que el unitario no podía ver.
    await esperarTodosEn(page, "911");
    expect(await hrefsGlobales(page)).not.toContain("tel:123");
    // El asistente, además, ofrece el 911 (pantalla "fuera de Colombia").
    await expect(page.getByRole("main").locator('a[href="tel:911"]').first()).toBeVisible();

    await elegirPais(page, "Colombia");
    await expect(page).not.toHaveURL(/[?&]pais=/);
    await esperarTodosEn(page, "123");
  });

  test("recargar /solicitar?pais=MX deja los enlaces globales en 911, nunca en 123", async ({ page }) => {
    await irA(page, "/solicitar?pais=MX");
    await esperarTodosEn(page, "911");
    await page.reload();
    await esperarTodosEn(page, "911");
    expect(await hrefsGlobales(page)).not.toContain("tel:123");
  });

  test("'Escribir en vez de elegir' conserva el país: México sigue en 911, nunca vuelve al 123", async ({ page }) => {
    await irA(page, "/solicitar");
    await elegirPais(page, "México");
    await esperarTodosEn(page, "911");
    await page.getByRole("link", { name: /escribir en vez de elegir/i }).click();
    await expect(page).toHaveURL(/modo=escribir/);
    await expect(page).toHaveURL(/[?&]pais=MX\b/);
    await esperarTodosEn(page, "911");
    expect(await hrefsGlobales(page)).not.toContain("tel:123");
  });

  test("al pasar de /solicitar al mapa el país elegido se conserva", async ({ page }) => {
    await irA(page, "/solicitar");
    await elegirPais(page, "México");
    await esperarTodosEn(page, "911");
    // El enlace de la barra inferior es un <Link>; en escritorio está oculto por CSS, así que se despacha el clic.
    await page.locator('nav[aria-label="Acciones rápidas"] a[href="/mapa?pais=MX"]').dispatchEvent("click");
    await expect(page).toHaveURL(/\/mapa\?pais=MX$/);
    await esperarTodosEn(page, "911");
    expect(await hrefsGlobales(page)).not.toContain("tel:123");
  });

  // La dirección PELIGROSA de quitar la limpieza al desmontar no se ve en /mapa (ahí el store se ignora):
  // es volver a /solicitar por navegación de cliente con otro país en la URL tras haber salido con Colombia
  // fijada. El estado se prueba en unitario (`pais-en-url.test.ts`, ciclo montar-desmontar); aquí se
  // comprueba el recorrido completo en navegador real: salir con Colombia y entrar a ?pais=MX sin recarga.
  test("salir con Colombia y volver por navegación de cliente a /solicitar?pais=MX da 911 desde el primer pintado", async ({ page }) => {
    await irA(page, "/solicitar");
    await esperarTodosEn(page, "123");
    await page.locator('nav[aria-label="Acciones rápidas"] a[href="/mapa"]').dispatchEvent("click");
    await expect(page).toHaveURL(/\/mapa$/);
    // Registra todo href tel: que aparezca desde que se navega, para cazar un 123 efímero.
    await page.evaluate(() => {
      const w = window as unknown as { __tels: string[] };
      w.__tels = [];
      // Solo cuenta lo pintado ya en /solicitar: mientras la ruta sigue en /mapa, el 123 es lo correcto.
      const anotar = () => {
        if (location.pathname !== "/solicitar") return;
        document.querySelectorAll<HTMLAnchorElement>('a[href^="tel:"]').forEach((a) => w.__tels.push(a.getAttribute("href") ?? ""));
      };
      new MutationObserver(anotar).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["href"] });
    });
    const navegó = await page.evaluate(() => {
      const next = (window as unknown as { next?: { router?: { push(href: string): void } } }).next;
      if (!next?.router) return false;
      next.router.push("/solicitar?pais=MX");
      return true;
    });
    test.skip(!navegó, "window.next.router no está disponible en este build: no hay forma de navegar por cliente sin un enlace");
    await expect(page).toHaveURL(/\/solicitar\?pais=MX/);
    await esperarTodosEn(page, "911");
    const vistos = await page.evaluate(() => (window as unknown as { __tels: string[] }).__tels);
    expect(vistos).not.toContain("tel:123");
  });
});
