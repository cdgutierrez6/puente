import { MAX_TEXTO, type Atajo } from "./constantes";

/**
 * Añade la frase de un atajo al final del texto. Idempotente: pulsar dos veces el mismo chip no
 * duplica la frase. Si ya no cabe en el tope, devuelve el texto tal cual (nunca lo corta a media
 * frase, que dejaría un mensaje de auxilio ininteligible).
 */
export function agregarAtajo(texto: string, atajo: Pick<Atajo, "frase">, max: number = MAX_TEXTO): string {
  if (texto.includes(atajo.frase)) return texto;
  const base = texto.trimEnd();
  const siguiente = base === "" ? atajo.frase : `${base} ${atajo.frase}`;
  return siguiente.length <= max ? siguiente : texto;
}

/** Enlace absoluto de seguimiento: lo que la persona copia para volver desde otro dispositivo. */
export function enlaceSeguimiento(origen: string, token: string): string {
  return `${origen.replace(/\/+$/, "")}/seguimiento/${encodeURIComponent(token)}`;
}
