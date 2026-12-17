/**
 * Qué portada sirve "/". UNA decisión, pura y testeada, para que nadie la disperse en JSX.
 *
 * La vitrina (héroe SVG, Sponsors, empresas) existe para convertir visitas en pruebas y apoyo,
 * y solo tiene sentido en la demostración pública Y con el rediseño activo. En piloto y
 * producción quien llega puede ser una persona afectada: ahí se conserva la portada de siempre
 * ("Pedir ayuda" arriba, sin patrocinio), con cualquier versión de interfaz.
 */
export type Portada = "vitrina" | "persona-afectada";

export function elegirPortada(contexto: { demo: boolean; uiV2: boolean }): Portada {
  return contexto.demo && contexto.uiV2 ? "vitrina" : "persona-afectada";
}
