import { expect, type Page } from "@playwright/test";

/**
 * Invariantes de interfaz reutilizables. Cada función LANZA (vía expect) si el invariante se
 * rompe; `e2e/meta/mutaciones.spec.ts` las ejecuta contra páginas deliberadamente rotas para
 * demostrar que de verdad pueden fallar.
 */

/** Tolerancia de 1 px: el redondeo subpíxel de Chromium suma 1 al ancho de scroll sin que haya desborde real. */
const TOLERANCIA_PX = 1;

interface MedicionDesborde {
  anchoContenido: number;
  anchoVisible: number;
  culpables: string[];
}

/**
 * Mide dos señales distintas, porque cualquiera sola puede mentir:
 *  - scrollWidth > clientWidth: hay scroll horizontal (lo que ve el usuario).
 *  - elementos que sobresalen del viewport: detecta contenido recortado por un `overflow-x:hidden`
 *    en html/body, que oculta el scroll pero deja el contenido inalcanzable.
 * Un elemento dentro de un contenedor con su propio scroll o recorte (tabla desplazable, mapa) no
 * cuenta: ese desborde es intencional y queda contenido.
 */
async function medirDesborde(page: Page): Promise<MedicionDesborde> {
  return page.evaluate((tolerancia) => {
    const raiz = document.documentElement;
    const anchoVisible = raiz.clientWidth;

    const recortaHorizontal = (el: Element): boolean => {
      for (let p = el.parentElement; p && p !== document.body && p !== raiz; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === "auto" || ox === "scroll" || ox === "hidden" || ox === "clip") return true;
      }
      return false;
    };

    const culpables: string[] = [];
    for (const el of Array.from(document.body.querySelectorAll("*"))) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) continue; // sr-only y píxeles de relleno
      if (rect.right <= anchoVisible + tolerancia) continue;
      const estilo = getComputedStyle(el);
      if (estilo.visibility === "hidden" || estilo.display === "none") continue;
      if (recortaHorizontal(el)) continue;
      const id = el.id ? `#${el.id}` : "";
      const clase = typeof el.className === "string" && el.className ? `.${el.className.split(/\s+/)[0]}` : "";
      culpables.push(`${el.tagName.toLowerCase()}${id}${clase} (derecha=${Math.round(rect.right)})`);
      if (culpables.length >= 5) break;
    }

    return { anchoContenido: Math.max(raiz.scrollWidth, document.body.scrollWidth), anchoVisible, culpables };
  }, TOLERANCIA_PX);
}

export async function expectSinScrollHorizontal(page: Page): Promise<void> {
  const m = await medirDesborde(page);
  expect(
    m.anchoContenido,
    `Scroll horizontal: el contenido mide ${m.anchoContenido}px y la ventana ${m.anchoVisible}px. Sobresalen: ${m.culpables.join(", ") || "(ninguno identificado)"}`,
  ).toBeLessThanOrEqual(m.anchoVisible + TOLERANCIA_PX);
  expect(
    m.culpables,
    `Elementos fuera del viewport (${m.anchoVisible}px) sin contenedor con scroll`,
  ).toEqual([]);
}

/** Aviso persistente de demo: visible, con el 123 y con el enlace a «Qué falta para el piloto». */
export async function expectBannerDemo(page: Page): Promise<void> {
  const banner = page.getByRole("region", { name: "Aviso: proyecto sin datos reales" });
  await expect(banner, "falta el aviso de versión de demostración").toBeVisible();
  await expect(banner).toContainText("sin datos reales", { ignoreCase: true });
  await expect(banner.locator('a[href="tel:123"]')).toBeVisible();
  await expect(banner.locator('a[href="/confianza#estado-del-piloto"]')).toBeVisible();
}

/**
 * El 123 es de vida o muerte: se exige un enlace tel:123 VISIBLE (no solo presente en el DOM).
 * No se ata a una región concreta porque la 404 y el aviso de demo lo llevan en componentes distintos.
 */
export async function expect123Visible(page: Page): Promise<void> {
  const enlaces = page.locator('a[href="tel:123"]');
  await expect(enlaces.first(), "no hay un enlace tel:123 en la página").toBeAttached();
  const visibles = await enlaces.evaluateAll((els) =>
    els.filter((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    }).length,
  );
  expect(visibles, "ningún enlace tel:123 es visible").toBeGreaterThan(0);
}

/** El aviso de demo es sticky: tras bajar hasta el final debe seguir pegado al borde superior. */
export async function expectBannerDemoPegado(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const banner = page.getByRole("region", { name: "Aviso: proyecto sin datos reales" });
  const caja = await banner.boundingBox();
  expect(caja, "el aviso de demo no tiene caja (no se renderiza)").not.toBeNull();
  expect(caja!.y, "el aviso de demo dejó de estar pegado arriba al hacer scroll").toBeGreaterThanOrEqual(-1);
  expect(caja!.y).toBeLessThanOrEqual(1);
}
