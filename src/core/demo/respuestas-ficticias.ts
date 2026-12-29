/**
 * Lo único que la organización puede escribir a un caso creado por un visitante (sin datos reales,
 * ADR-0010). Son frases fijas: ninguna promete ayuda y todas dicen que es una prueba. Sin imports de
 * Node: las usan el servidor (para admitirlas) y el panel (para pintar los botones).
 */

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
  "A este caso lo creó alguien que está probando el proyecto: solo puedes enviar las respuestas de prueba.";
