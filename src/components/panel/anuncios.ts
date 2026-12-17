/**
 * Canal de avisos del panel. El resultado de una acción (éxito o error) se anuncia en UNA región
 * `aria-live` persistente (RegionAnuncios) y no junto al botón: tras un éxito la página se
 * revalida y el botón puede desaparecer, y un aviso montado dentro de él se perdería antes de que
 * el lector de pantalla lo lea. Un evento de ventana desacopla a quien avisa de quien muestra.
 */

export const EVENTO_ANUNCIO = "puente:anuncio";

export type TipoAnuncio = "ok" | "error";
export interface Anuncio {
  tipo: TipoAnuncio;
  texto: string;
}

export function anunciar(anuncio: Anuncio): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<Anuncio>(EVENTO_ANUNCIO, { detail: anuncio }));
}
