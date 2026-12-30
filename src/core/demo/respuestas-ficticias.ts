import { RESPUESTAS_RAPIDAS, type RespuestaRapida } from "../relay/respuestas-rapidas";

/**
 * Lo único que se puede guardar en un hilo sin datos reales (ADR-0010), en los dos sentidos. Son frases fijas: ninguna promete ayuda. Sin imports de Node: las
 * usan el servidor (para admitirlas) y las pantallas (para pintar los botones).
 */

/** La persona: las respuestas de un toque más la que contesta «¿cuántas personas son?». */
export const RESPUESTAS_VISITANTE_FICTICIAS: readonly RespuestaRapida[] = [
  ...RESPUESTAS_RAPIDAS,
  { id: "somos-tres", etiqueta: "Somos 3", cuerpo: "Prueba: somos 3 personas (dato ficticio)." },
];

export function esRespuestaVisitanteFicticia(cuerpo: string): boolean {
  return RESPUESTAS_VISITANTE_FICTICIAS.some((r) => r.cuerpo === cuerpo);
}

export const MENSAJE_VISITANTE_SOLO_RESPUESTAS_FIJAS =
  "En este caso de prueba solo se envían respuestas fijas: el hilo lo puede leer otra persona en el panel de ejemplo.";

/** La organización: todas dicen que es una prueba. */
export interface RespuestaOrgFicticia {
  id: "visto" | "personas" | "sigue";
  cuerpo: string;
}

export const RESPUESTAS_ORG_FICTICIAS: readonly RespuestaOrgFicticia[] = [
  { id: "visto", cuerpo: "Prueba: vi tu caso en el panel de ejemplo. Nadie va a ir." },
  { id: "personas", cuerpo: "Prueba: ¿cuántas personas son? Responde con datos ficticios." },
  { id: "sigue", cuerpo: "Prueba: ¿la situación sigue igual? Esto no es un equipo de ayuda." },
];

export function esRespuestaOrgFicticia(cuerpo: string): boolean {
  return RESPUESTAS_ORG_FICTICIAS.some((r) => r.cuerpo === cuerpo);
}

export const MENSAJE_SOLO_RESPUESTAS_DE_PRUEBA =
  "Sin datos reales, al hilo solo se envían respuestas de prueba: lo puede leer otra persona.";

/** Junto a la caja de los casos sembrados, que no hace ninguna petición. */
export const AVISO_CAJA_DE_PRUEBA = "Puedes probar a escribir: no se envía ni se guarda, solo lo ves tú.";
