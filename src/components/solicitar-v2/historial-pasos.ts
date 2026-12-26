/**
 * El botón Atrás del celular retrocede un PASO en vez de sacar del formulario. Solo se guarda en
 * `history.state` el número de paso: ninguna respuesta queda en el navegador (decisión de privacidad
 * del asistente, ver WizardSolicitud). Por eso recargar la página sí empieza de nuevo.
 */
import { PASO_DEL_BLOQUEO, PASO_LUGAR, motivoBloqueo, type PasoWizard, type Respuestas } from "./respuestas";

export interface EstadoDePaso {
  puentePaso: PasoWizard;
  /** Paso de la entrada anterior: permite que el «Atrás» de la pantalla reutilice el historial. */
  puenteDe?: PasoWizard;
}

export interface HistorialDePasos {
  state: unknown;
  pushState(estado: EstadoDePaso, titulo: string): void;
  replaceState(estado: EstadoDePaso, titulo: string): void;
  back(): void;
}

const leer = (estado: unknown) => (estado ?? {}) as Partial<EstadoDePaso>;

/** Paso que corresponde a la entrada actual. La entrada con la que se llegó no lleva marca: es el primero. */
export function pasoDelHistorial(estado: unknown): PasoWizard {
  return leer(estado).puentePaso ?? PASO_LUGAR;
}

/**
 * Registra el cambio de paso. Avanzar crea una entrada. Retroceder usa `back()` si la entrada anterior
 * es justo ese paso (así el historial no crece en zigzag); si no, sustituye la actual.
 * Devuelve true cuando se llamó a `back()`.
 */
export function registrarPaso(historial: HistorialDePasos, desde: PasoWizard, hacia: PasoWizard): boolean {
  if (hacia > desde) {
    historial.pushState({ puentePaso: hacia, puenteDe: desde }, "");
    return false;
  }
  if (leer(historial.state).puenteDe === hacia) {
    historial.back();
    return true;
  }
  historial.replaceState({ puentePaso: hacia }, "");
  return false;
}

/**
 * history.state sobrevive a una recarga, pero el asistente arranca de nuevo en el paso 1: al montar, la
 * entrada actual se vuelve a marcar (conservando lo que el router de Next guarda en ella).
 */
export function marcarEntrada(historial: HistorialDePasos, paso: PasoWizard = PASO_LUGAR): void {
  const resto = { ...leer(historial.state) };
  delete resto.puenteDe;
  historial.replaceState({ ...resto, puentePaso: paso }, "");
}

/** El paso más lejano que las respuestas actuales permiten ver, sin pasar de `destino`. */
export function pasoPermitido(destino: PasoWizard, r: Respuestas, modoDemo: boolean): PasoWizard {
  const motivo = motivoBloqueo(r, modoDemo);
  return motivo && PASO_DEL_BLOQUEO[motivo] < destino ? PASO_DEL_BLOQUEO[motivo] : destino;
}

export interface SituacionDelAsistente {
  paso: PasoWizard;
  r: Respuestas;
  modoDemo: boolean;
  hayConfirmacion: boolean;
}

/** Atrás/Adelante del navegador. Devuelve el paso que hay que mostrar, o null si no hay que cambiar nada. */
export function atenderNavegacion(
  historial: HistorialDePasos,
  estado: unknown,
  { paso, r, modoDemo, hayConfirmacion }: SituacionDelAsistente,
): PasoWizard | null {
  // Sin estado no es una entrada del asistente (p. ej. el salto a "#contenido").
  if (estado === null || estado === undefined) return null;
  // Con la confirmación a la vista, las entradas de los pasos se saltan: un solo "Atrás" sale.
  if (hayConfirmacion) {
    if (leer(estado).puentePaso !== undefined) historial.back();
    return null;
  }
  const pedido = pasoDelHistorial(estado);
  const permitido = pasoPermitido(pedido, r, modoDemo);
  if (permitido === pedido) return pedido;
  // Entrada que ya no se puede mostrar: si no cambiaría nada a la vista, se salta.
  if (permitido === paso) {
    historial.back();
    return null;
  }
  marcarEntrada(historial, permitido);
  return permitido;
}
