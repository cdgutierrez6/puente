/**
 * Todo el texto visible del selector, en un solo sitio (es-CO, tuteo, sin jerga ni promesas).
 * Un test lo pasa por la lista negra del glosario: si alguien añade una palabra vetada, la build cae.
 */
export const TEXTO_LUGAR = {
  /** Etiqueta de la fila fija: siempre disponible, también cuando la lista no cargó. */
  noEncuentro: "No encuentro mi lugar",
  elige: "Elige de la lista",
  escribe: "Escribe y elige de la lista",
  referenciaEtiqueta: "¿Cómo lo llamas? (opcional)",
  referenciaAyuda: "Puedes dejarlo en blanco. Con lo que sepas nos basta.",
  cargando: "Cargando lugares…",
  falloCarga: "No se pudo cargar la lista. Revisa tu conexión.",
  reintentar: "Reintentar",
  sugerenciaSi: "Sí, es ese",
  sugerenciaOtro: "No, elegir otro",
  listaEtiqueta: "Lugares sugeridos",
} as const;

export const textoSugerencia = (nombre: string) => `Parece que estás cerca de ${nombre}. ¿Es ese tu lugar?`;

export interface DatosAnuncio {
  readonly cargando: boolean;
  readonly falloCarga: boolean;
  readonly elegido: string | null;
  readonly abierto: boolean;
  readonly sugerencias: number;
}

/**
 * Frase para el lector de pantalla (región `role="status"`). Se calcula aquí, y no en el JSX,
 * para poder probar cada estado. Cuenta solo las sugerencias de lugares: la fila fija "No encuentro
 * mi lugar" se anuncia siempre aparte.
 */
export function anuncioLista(d: DatosAnuncio): string {
  if (d.cargando) return TEXTO_LUGAR.cargando;
  if (d.falloCarga) return TEXTO_LUGAR.falloCarga;
  if (d.elegido) return `Lugar elegido: ${d.elegido}.`;
  if (!d.abierto) return "";
  if (d.sugerencias === 0) return `Sin resultados. Puedes elegir «${TEXTO_LUGAR.noEncuentro}».`;
  const palabra = d.sugerencias === 1 ? "sugerencia" : "sugerencias";
  return `${d.sugerencias} ${palabra}, más «${TEXTO_LUGAR.noEncuentro}». Usa las flechas para recorrerlas.`;
}
