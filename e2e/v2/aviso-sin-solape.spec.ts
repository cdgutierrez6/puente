import type { Locator } from "@playwright/test";
import { RESUMEN_PROYECTO, ROTULO_PROYECTO } from "../../src/content/aviso-proyecto";
import { expect, test } from "../support/fixtures";
import { irA } from "../support/navegacion";

/**
 * Los elementos del aviso "sin datos reales" no se pisan. Regresión: en celular la etiqueta amarilla
 * tapaba la segunda línea de "No atiende emergencias reales" y "No" quedaba suelta a su derecha. Un test
 * de marcado no lo ve: hay que medir cajas en un navegador.
 */

/** Cada tamaño se prueba en las dos orientaciones. */
const TAMANOS = [[320, 568], [360, 740], [390, 844], [412, 915], [768, 1024], [1280, 800]] as const;
const TEMAS = ["light", "dark"] as const;
/**
 * La caja de un texto es la de la fuente (ascendentes y descendentes incluidos) y con interlineado
 * apretado sobresale hasta 1 px de su línea sin que las letras se toquen.
 */
const HOLGURA_DE_FUENTE_PX = 1;

/** Pares de textos visibles del aviso cuyas cajas se cruzan. La etiqueta cuenta con su fondo entero. */
const solapes = (region: Locator) =>
  region.evaluate((raiz, holgura) => {
    const piezas: { texto: string; cajas: DOMRect[] }[] = [];
    const recorrido = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let nodo = recorrido.nextNode(); nodo; nodo = recorrido.nextNode()) {
      const elemento = nodo.parentElement as HTMLElement;
      const texto = nodo.textContent?.trim() ?? "";
      if (!texto || !elemento.checkVisibility()) continue;
      const rango = document.createRange();
      rango.selectNodeContents(nodo);
      const conFondo = getComputedStyle(elemento).backgroundColor !== "rgba(0, 0, 0, 0)";
      piezas.push({ texto, cajas: conFondo ? [elemento.getBoundingClientRect()] : [...rango.getClientRects()] });
    }
    return piezas.flatMap((a, i) =>
      piezas.slice(i + 1).flatMap((b) =>
        a.cajas.some((p) =>
          b.cajas.some(
            (q) =>
              Math.min(p.right, q.right) - Math.max(p.left, q.left) > 0.5 &&
              Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > holgura + 0.1,
          ),
        )
          ? [`"${a.texto}" pisa "${b.texto}"`]
          : [],
      ),
    );
  }, HOLGURA_DE_FUENTE_PX);

for (const tema of TEMAS) {
  test.describe(`aviso sin datos reales, tema ${tema}`, () => {
    test.use({ colorScheme: tema });

    for (const [corto, largo] of TAMANOS) {
      for (const [ancho, alto] of [[corto, largo], [largo, corto]]) {
        test(`${ancho}x${alto}: nada se pisa, plegado ni desplegado`, async ({ page }) => {
          await page.setViewportSize({ width: ancho, height: alto });
          await irA(page, "/");
          await page.evaluate(() => document.fonts.ready);
          const region = page.getByRole("region", { name: "Aviso: proyecto sin datos reales" });
          await expect(region).toContainText(ROTULO_PROYECTO);
          expect(await solapes(region)).toEqual([]);

          const boton = region.getByRole("button");
          if (!(await boton.isVisible())) return;

          // Fila plegada: la advertencia va en su propio renglón, entera y debajo de la etiqueta.
          const etiqueta = await boton.getByText(ROTULO_PROYECTO, { exact: true }).boundingBox();
          const lineas = await boton.getByText(RESUMEN_PROYECTO).evaluate((el) => {
            const rango = document.createRange();
            rango.selectNodeContents(el);
            return [...rango.getClientRects()].map((c) => c.top);
          });
          expect(lineas, "la advertencia quedó partida: una palabra suelta").toHaveLength(1);
          expect(lineas[0]).toBeGreaterThanOrEqual((etiqueta?.y ?? 0) + (etiqueta?.height ?? 0) - HOLGURA_DE_FUENTE_PX);

          await expect(async () => {
            await boton.click();
            await expect(boton).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 });
          }).toPass();
          expect(await solapes(region)).toEqual([]);
        });
      }
    }
  });
}
