// @ts-check
import { registrarFoco } from "./camara.mjs";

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
 * La cámara de la escena (si la tiene) sigue este enfoque: ver lib/camara.mjs.
 * @param {import("playwright").Locator} destino
 */
export async function enfocar(destino) {
  const en = Date.now(); // la cámara arranca a la vez que el desplazamiento de la página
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
  registrarFoco(destino.page(), en, await cajaAsentada(destino));
}

/** La caja del elemento cuando el desplazamiento suave ya terminó (dos medidas iguales). */
async function cajaAsentada(/** @type {import("playwright").Locator} */ destino) {
  let previa = await destino.boundingBox();
  for (let i = 0; i < 15; i++) {
    await destino.page().waitForTimeout(100);
    const caja = await destino.boundingBox();
    if (!caja) break;
    if (previa && Math.abs(caja.y - previa.y) < 1) return caja;
    previa = caja;
  }
  if (!previa) throw new Error("enfocar: elemento sin caja visible");
  return previa;
}

/**
 * Toque visible: enfoca, lleva el cursor y pulsa. Solo contra instancias locales (lo valida el capítulo).
 * @param {import("playwright").Page} pagina @param {import("playwright").Locator} destino
 */
export async function tocar(pagina, destino) {
  await enfocar(destino); // vuelve cuando el scroll ya terminó
  const caja = await destino.boundingBox();
  if (!caja) throw new Error("tocar: elemento sin caja visible");
  await pagina.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2, { steps: 14 });
  await destino.click();
}
