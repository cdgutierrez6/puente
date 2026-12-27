/**
 * PANTALLA BAJA: celular en horizontal (o zoom alto). Mismo corte que la variante `bajo:` de
 * src/app/globals.css (lo compara un test). En CSS se usa `bajo:`; esto es para lo que decide el JS.
 */
import { useSyncExternalStore } from "react";

export const CONSULTA_PANTALLA_BAJA = "(max-height: 420px)";

export const esPantallaBaja = (): boolean => window.matchMedia(CONSULTA_PANTALLA_BAJA).matches;

function suscribir(avisar: () => void): () => void {
  const consulta = window.matchMedia(CONSULTA_PANTALLA_BAJA);
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}

/** En el servidor no hay pantalla: se asume alta (lo fijo de siempre) y el CSS ya pinta bien. */
export function usePantallaBaja(): boolean {
  return useSyncExternalStore(suscribir, esPantallaBaja, () => false);
}
