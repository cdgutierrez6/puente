// @ts-check
/** Escena de la portada real (c7 y c8a la abren igual): aviso, 123, qué es y botón de pedir ayuda. */
import { enfocar, guion } from "./guion.mjs";
import { revisada, visible } from "./recorrido.mjs";

/** Botón de apoyo económico y los textos que lo acompañan. El dinero solo va en los capítulos de apoyo. */
const SIN_APOYO = 'a[href*="github.com/sponsors"], a[href*="github.com/sponsors"] ~ p { display: none !important; }';

/**
 * @param {string} narracion
 * @param {{ sinApoyo?: boolean }} [opciones] `sinApoyo` tapa el botón de apoyo (declararlo en `oculta`)
 * @returns {import("./capitulo.mjs").Escena}
 */
export const escenaPortada = (narracion, { sinApoyo = false } = {}) => ({
  tipo: "movil",
  css: sinApoyo ? SIN_APOYO : undefined,
  camara: true,
  ruta: "/",
  titulo: "La portada",
  narracion,
  acciones: revisada((p, a) =>
    guion(a, [
      // El padre de la etiqueta: enmarcar solo la etiqueta dibujaba el marco encima de la advertencia.
      [0, () => enfocar(visible(p, /Proyecto completo, sin datos reales/i).locator(".."))],
      [0.3, () => enfocar(p.getByRole("heading", { level: 1 }))],
      [0.55, () => enfocar(visible(p, /todavía no atiende emergencias/i))],
      [0.78, () => enfocar(p.locator('main a[href^="tel:"], a[href^="tel:"]').filter({ visible: true }).first())],
    ]),
  ),
});
