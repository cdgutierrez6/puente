import type { NivelPrioridad } from "@/core/domain/enums";

/**
 * Glosario ÚNICO de la interfaz: cada término visible al usuario se escribe aquí y en ningún
 * otro sitio. Un mismo concepto con dos nombres ("Reclamar" en el panel, "Tomar caso" en la
 * ayuda) es una fuente de confusión para quien coordina bajo presión.
 *
 * Las claves de prioridad son las del dominio (src/core/domain/enums.ts): un test comprueba que
 * no falte ninguna, de modo que añadir un nivel nuevo sin etiqueta rompe la build.
 */

/** Nombre corto del nivel (insignias, tablas, filtros). Siempre con tilde. */
export const ETIQUETA_PRIORIDAD: Record<NivelPrioridad, string> = {
  CRITICO: "Crítico",
  ALTO: "Alto",
  MEDIO: "Medio",
  INFORMATIVO: "Informativo",
};

/**
 * Frase para quien pidió ayuda ("Prioridad: Crítica — …"). Concuerda en femenino con "prioridad"
 * y no depende de quién la lea: sirve igual en la confirmación y en el seguimiento.
 */
export const PRIORIDAD_HUMANA: Record<NivelPrioridad, string> = {
  CRITICO: "Crítica — marcada como riesgo para la vida.",
  ALTO: "Alta — se atenderá lo antes posible.",
  MEDIO: "Media.",
  INFORMATIVO: "Informativa.",
};

/** De mayor a menor gravedad: el orden en que se listan filtros y leyendas. */
export const ORDEN_PRIORIDAD: readonly NivelPrioridad[] = ["CRITICO", "ALTO", "MEDIO", "INFORMATIVO"];

/** Acepta un string cualquiera (viene de la BD o de un JSON) sin lanzar: devuelve el original si no lo conoce. */
export function etiquetaPrioridad(nivel: string): string {
  return nivel in ETIQUETA_PRIORIDAD ? ETIQUETA_PRIORIDAD[nivel as NivelPrioridad] : nivel;
}

export function descripcionPrioridad(nivel: string): string {
  return nivel in PRIORIDAD_HUMANA ? PRIORIDAD_HUMANA[nivel as NivelPrioridad] : nivel;
}

/** Verbos y sustantivos del flujo de coordinación. */
export const TERMINOS = {
  tomarCaso: "Tomar caso",
  hiloMediado: "Hilo mediado",
  seguimiento: "Seguimiento",
  coordinador: "Coordinador",
} as const;
