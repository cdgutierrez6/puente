// @ts-check
/**
 * Detector de datos personales en lo que se VE en una grabación. Puro. El enmascarado de panel-local.mjs
 * es una defensa; esto es la comprobación: si algo se escapa, la grabación falla en vez de publicarse.
 * Los mensajes NO repiten el dato (no se filtra un correo o teléfono en logs); solo dicen qué es y dónde.
 */
import { PRIVACIDAD } from "./config.mjs";

const CORREO = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
/** Celular colombiano (3xx xxx xxxx), con o sin +57 y separadores. Los 123/119/132/144 no casan (3 dígitos). */
const TELEFONO = /(?<![\d])(?:\+?57[\s.-]?)?3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}(?![\d])/g;

/**
 * @param {string} texto lo visible: innerText más valores/atributos de campos
 * @param {{ correosPermitidos?: readonly string[] }} [o]
 * @returns {string[]} descripciones de cada hallazgo (sin el dato en claro)
 */
export function detectarDatosPersonales(texto, { correosPermitidos = PRIVACIDAD.correosPermitidos } = {}) {
  const permitidos = new Set(correosPermitidos.map((c) => c.toLowerCase()));
  const hallazgos = [];
  for (const c of texto.match(CORREO) ?? []) {
    if (!permitidos.has(c.toLowerCase())) hallazgos.push(`correo visible (${c[0]}***@${c.split("@")[1].split(".").pop()})`);
  }
  for (const t of texto.match(TELEFONO) ?? []) hallazgos.push(`teléfono visible (termina en ${t.replace(/\D/g, "").slice(-2)})`);
  return hallazgos;
}

/**
 * Lee lo visible de la página (texto y campos) y falla si hay datos personales.
 * Limitación honesta: mira la página tal como QUEDA al final de la escena, no cada cuadro.
 * @param {import("playwright").Page} pagina @param {string} donde
 */
export async function exigirPantallaSinDatosPersonales(pagina, donde) {
  const visible = await pagina.evaluate(() => {
    const campos = [...document.querySelectorAll("input, textarea, [title], [aria-label]")].flatMap((e) => [
      /** @type {HTMLInputElement} */ (e).value ?? "",
      e.getAttribute("placeholder") ?? "",
      e.getAttribute("title") ?? "",
      e.getAttribute("aria-label") ?? "",
    ]);
    return [document.body.innerText, ...campos].join("\n");
  });
  const h = detectarDatosPersonales(visible);
  if (h.length) throw new Error(`${donde}: datos personales a la vista: ${[...new Set(h)].join(", ")}. Amplía el enmascarado del capítulo.`);
}
