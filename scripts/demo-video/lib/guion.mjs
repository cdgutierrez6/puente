// @ts-check
/**
 * Guion de una escena en FRACCIONES de la voz: cada paso cambia algo en pantalla (resalte, scroll, toque) cuando
 * la voz va por ahí, y la escena dura al menos lo que la narración (pantalla congelada = error del compositor).
 */

/**
 * @param {import("./ayudas.mjs").Ayudas} a
 * @param {ReadonlyArray<readonly [number, () => Promise<unknown>]>} pasos [fracción 0..1 de la voz, qué hacer], en orden
 */
export async function guion(a, pasos) {
  for (const [fraccion, paso] of pasos) {
    await a.hastaFraccionDeVoz(fraccion);
    await paso();
  }
  await a.hastaSegundo(a.duracionVoz + 0.5);
}

/**
 * Centra con suavidad el elemento y lo enmarca (un solo marco a la vez; usa outline, no cambia el diseño).
 * @param {import("playwright").Locator} destino
 */
export async function enfocar(destino) {
  await destino.waitFor({ state: "visible", timeout: 15000 });
  await destino.evaluate((el) => {
    for (const previo of document.querySelectorAll("[data-demo-resalte]")) {
      /** @type {HTMLElement} */ (previo).style.outline = "";
      previo.removeAttribute("data-demo-resalte");
    }
    const h = /** @type {HTMLElement} */ (el);
    h.setAttribute("data-demo-resalte", "1");
    h.style.outline = "4px solid #2dd4bf";
    h.style.outlineOffset = "4px";
    h.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}

/**
 * Toque visible: enfoca, lleva el cursor y pulsa. Solo contra instancias locales (lo valida el capítulo).
 * @param {import("playwright").Page} pagina @param {import("playwright").Locator} destino
 */
export async function tocar(pagina, destino) {
  await enfocar(destino);
  await pagina.waitForTimeout(550); // que termine el scroll antes de medir
  const caja = await destino.boundingBox();
  if (!caja) throw new Error("tocar: elemento sin caja visible");
  await pagina.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2, { steps: 14 });
  await destino.click();
}
