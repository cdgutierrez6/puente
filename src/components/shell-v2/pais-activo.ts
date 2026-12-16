/**
 * País que el asistente de /solicitar acaba de fijar, publicado a través de un store externo.
 * PORQUÉ existe: el asistente escribe `?pais=` con `history.replaceState` (sirve para recargar y
 * compartir el enlace), pero Next publica esa URL a `useSearchParams()` dentro de una transición de
 * React que en la práctica no llegó a completarse: la barra roja, el aviso DEMO y la pestaña "Llamar"
 * seguían en tel:123 con México elegido (verificado a mano en Chrome real). El shell no puede
 * depender de que el router refleje un `replaceState`, así que lee este store, que se actualiza en
 * el mismo efecto que escribe la URL. Mismo patrón que `demo/RecorridoDemo.tsx` (store externo +
 * `useSyncExternalStore`).
 *
 * Tres estados, y los tres significan algo distinto:
 *  - `undefined`: nadie fijó país; el shell usa solo la URL (servidor, hidratación y otras rutas).
 *  - `null`: el asistente fijó Colombia, que no lleva parámetro.
 *  - string: código ISO ("MX") o "XX" ("No encuentro mi lugar").
 */
export type PaisActivo = string | null | undefined;

let paisActivo: PaisActivo = undefined;
const oyentes = new Set<() => void>();

/** Fija (o suelta, con `undefined`) el país. Solo notifica si el valor cambió. */
export function fijarPaisActivo(valor: PaisActivo): void {
  if (Object.is(valor, paisActivo)) return;
  paisActivo = valor;
  oyentes.forEach((avisar) => avisar());
}

/** Alta de un oyente; devuelve la baja. Firma de `useSyncExternalStore`. */
export function suscribirPaisActivo(avisar: () => void): () => void {
  oyentes.add(avisar);
  return () => {
    oyentes.delete(avisar);
  };
}

export function leerPaisActivo(): PaisActivo {
  return paisActivo;
}

/**
 * Snapshot del servidor y de la hidratación: siempre `undefined`, para que el HTML del servidor y el
 * primer render del cliente coincidan (los dos salen de la URL) y no haya desajuste de hidratación.
 */
export function leerPaisActivoEnServidor(): PaisActivo {
  return undefined;
}
