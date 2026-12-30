// @ts-check
/** Escena de la portada real (c7 y c8a la abren igual): aviso, 123, qué es y botón de pedir ayuda. */
import { enfocar, guion } from "./guion.mjs";
import { revisada, visible } from "./recorrido.mjs";

/** @param {string} narracion @returns {import("./capitulo.mjs").Escena} */
export const escenaPortada = (narracion) => ({
  tipo: "movil",
  camara: true,
  ruta: "/",
  titulo: "La portada",
  narracion,
  acciones: revisada((p, a) =>
    guion(a, [
      [0, () => enfocar(visible(p, /Proyecto completo, sin datos reales/i))],
      [0.3, () => enfocar(p.getByRole("heading", { level: 1 }))],
      [0.55, () => enfocar(visible(p, /todavía no atiende emergencias/i))],
      [0.78, () => enfocar(p.locator('main a[href^="tel:"], a[href^="tel:"]').filter({ visible: true }).first())],
    ]),
  ),
});
