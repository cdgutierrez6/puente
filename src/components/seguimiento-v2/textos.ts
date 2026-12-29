/**
 * Textos de la pantalla de seguimiento v2 (persona afectada). Sin jerga y sin promesas: Puente no
 * rescata ni sabe cuándo responderá alguien. Un test pasa todo esto por el glosario (JERGA_PROHIBIDA
 * y PROMESAS_PROHIBIDAS), así que añadir una frase que prometa rompe la build.
 */

export const TEXTO_SEGUIMIENTO = {
  titulo: "Seguimiento de tu caso",
  sinTiempos: "Puente no puede decirte cuándo te van a responder.",
  hilosVacio:
    "Todavía ninguna organización ha abierto una conversación contigo. Cuando alguien tome tu caso, podrás hablar con ellos aquí, sin compartir tu número de teléfono.",
  /** Sin datos reales: nadie va a tomar el caso; quien prueba puede hacerlo desde el panel. */
  hilosVacioFicticio:
    "Este caso es ficticio y nadie va a responder. Para ver la conversación, entra al panel de ejemplo y tómalo tú.",
  sinMensajes: "Sin mensajes todavía.",
  conversacion: "Conversación segura",
  conversacionDetalle: "(tu teléfono no se comparte)",
  conversacionFicticia: "Conversación de prueba",
  peligroAhora: "Si el peligro es ahora, llama de una vez:",
  nuncaDinero: "Puente nunca te pedirá dinero ni datos de pago.",
} as const;

export const TEXTO_RESPUESTAS_RAPIDAS = {
  titulo: "Responde con un toque",
  ayuda: "Se lo enviamos a la organización de esta conversación. Tu caso no se cierra solo.",
  enviado: "Enviado. La organización lo verá cuando abra la conversación.",
  error: "No se pudo enviar. Revisa tu conexión e intenta de nuevo.",
} as const;

/** Sin datos reales no hay organización que reciba nada. */
export const TEXTO_RESPUESTAS_FICTICIAS = {
  ayuda: "Se guarda en esta conversación de prueba. No llega a ningún equipo de ayuda.",
  enviado: "Guardado en la conversación de prueba. Lo ve quien la abra en el panel de ejemplo.",
} as const;

export interface RespuestaRapida {
  id: "sigo-igual" | "ya-no-necesito" | "cambio-algo";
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
