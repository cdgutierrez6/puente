/** Superficie mínima de `document` que usa el polling (permite probarlo sin DOM). */
export interface DocumentoVisible {
  visibilityState: string;
  addEventListener(tipo: "visibilitychange", fn: () => void): void;
  removeEventListener(tipo: "visibilitychange", fn: () => void): void;
}

export const INTERVALO_POLLING_MS = 30_000;
/** Al volver a la pestaña no se refresca si el último refresco fue hace menos de esto (evita ráfagas). */
export const REFRESCO_MIN_MS = 5_000;

interface Opciones {
  documento: DocumentoVisible;
  refrescar: () => void;
  intervaloMs?: number;
  ahora?: () => number;
}

/**
 * Polling suave: refresca cada `intervaloMs` SOLO con la pestaña visible (no gasta datos en una
 * pestaña olvidada, importante con planes prepago) y al volver a verla si ya pasó
 * REFRESCO_MIN_MS. Devuelve la función que lo detiene. `refrescar` lo invoca también el botón
 * manual; el botón avisa con `marcarRefresco` para no duplicar un refresco inmediato.
 */
export function iniciarPolling({ documento, refrescar, intervaloMs = INTERVALO_POLLING_MS, ahora = Date.now }: Opciones) {
  let ultimo = ahora();
  const lanzar = () => {
    ultimo = ahora();
    refrescar();
  };
  const timer = setInterval(() => {
    if (documento.visibilityState === "visible") lanzar();
  }, intervaloMs);
  const alCambiarVisibilidad = () => {
    if (documento.visibilityState === "visible" && ahora() - ultimo >= REFRESCO_MIN_MS) lanzar();
  };
  documento.addEventListener("visibilitychange", alCambiarVisibilidad);
  return {
    marcarRefresco: () => {
      ultimo = ahora();
    },
    detener: () => {
      clearInterval(timer);
      documento.removeEventListener("visibilitychange", alCambiarVisibilidad);
    },
  };
}
