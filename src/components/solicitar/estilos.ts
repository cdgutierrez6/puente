/**
 * Clases compartidas por los controles del formulario. Un campo mide al menos 44 px de alto
 * (WCAG 2.5.5) y el error se distingue por borde Y texto, nunca solo por color (WCAG 1.4.1).
 */
export function claseCampo(invalido: boolean): string {
  return [
    "mt-1 block min-h-11 w-full rounded-lg border bg-white p-3 text-base",
    invalido ? "border-red-700 ring-1 ring-red-700" : "border-gray-300",
  ].join(" ");
}

export const CLASE_ETIQUETA = "block text-sm font-medium";
