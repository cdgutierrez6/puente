/**
 * PANTALLA BAJA: celular en horizontal (o zoom alto). Mismo corte que la variante `bajo:` de
 * src/app/globals.css (lo compara un test). En CSS se usa `bajo:`; esto es para lo que decide el JS.
 */
import { useSyncExternalStore } from "react";

export const CONSULTA_PANTALLA_BAJA = "(max-height: 420px)";

/** Baja y con ancho para poner en una fila las pestañas y "borrar": la barra compacta (variante `bajo-ancho:`). */
export const CONSULTA_BARRA_COMPACTA = `${CONSULTA_PANTALLA_BAJA} and (min-width: 480px)`;

export const esPantallaBaja = (): boolean => window.matchMedia(CONSULTA_PANTALLA_BAJA).matches;

const esBarraCompacta = (): boolean => window.matchMedia(CONSULTA_BARRA_COMPACTA).matches;

function suscribir(avisar: () => void): () => void {
  const consulta = window.matchMedia(CONSULTA_BARRA_COMPACTA);
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}

/** En el servidor no hay pantalla: se asume alta (lo fijo de siempre) y el CSS ya pinta bien. */
export function useBarraCompacta(): boolean {
  return useSyncExternalStore(suscribir, esBarraCompacta, () => false);
}
