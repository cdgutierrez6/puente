/**
 * Respuestas de un toque de la persona afectada. FUENTE ÚNICA: las pintan las pantallas de
 * seguimiento y el servidor las usa para admitirlas cuando el caso no acepta texto libre (ADR-0010).
 * Sin imports: la usan componentes de cliente y core.
 */
export interface RespuestaRapida {
  id: "sigo-igual" | "ya-no-necesito" | "cambio-algo" | "somos-tres";
  /** Lo que dice el botón. */
  etiqueta: string;
  /** Lo que recibe la organización en la conversación (primera persona, como si lo escribiera la persona). */
  cuerpo: string;
}

export const RESPUESTAS_RAPIDAS: readonly RespuestaRapida[] = [
  { id: "sigo-igual", etiqueta: "Sigo igual", cuerpo: "Sigo igual: mi situación no ha cambiado." },
  { id: "ya-no-necesito", etiqueta: "Ya no necesito ayuda", cuerpo: "Ya no necesito ayuda. Gracias." },
  { id: "cambio-algo", etiqueta: "Cambió algo", cuerpo: "Algo cambió en mi situación." },
];
