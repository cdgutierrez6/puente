import type { FaseIncidente } from "../domain/enums";

/**
 * Piso de k-anonimato: mínimo de solicitudes para publicar/considerar una zona a nivel fino.
 * FUENTE ÚNICA DE VERDAD — el mapa público (supresión) y el índice (soporte) lo comparten.
 */
export const UMBRAL_K_ANONIMATO = 5;

/**
 * CONTRATO del módulo core/zones — índice de vulnerabilidad por zona, FASE-CONSCIENTE.
 *
 * Reglas duras (PLAN.md §5, §10.bis):
 *  - Trabaja SOLO con señales AGREGADAS por municipio desde fuentes públicas oficiales
 *    (DANE IPM, SGC, UNGRD) + conteo agregado de solicitudes. CERO PII. CERO perfiles de personas.
 *  - Pesos FASE-CONSCIENTES: en AGUDA domina el impacto del evento; en RECUPERACION sube
 *    la vulnerabilidad estructural. Nunca dejar que la pobreza crónica (IPM) despriorice un
 *    municipio acomodado ARRASADO por el evento.
 *  - Pesos VISIBLES y auditables (se persisten con el resultado), no caja negra.
 *  - Supresión small-cell: por debajo de un umbral de personas, no publicar a nivel fino.
 */

export interface CapasZona {
  /** Índice de Pobreza Multidimensional normalizado 0..1 (DANE). Vulnerabilidad estructural. */
  ipm: number;
  /** Exposición a amenaza 0..1 (SGC sísmica/deslizamiento, IDEAM inundación). */
  amenaza: number;
  /** Exposición/capacidad 0..1 (densidad, vías, hospitales/albergues). */
  exposicion: number;
  /** Impacto del evento 0..1 (solicitudes agregadas + reportes oficiales de la zona). */
  impactoEvento: number;
}

export type PesosZona = Record<keyof CapasZona, number>;

/** Pesos por fase. La suma de cada set = 1. Auditable. */
export const PESOS_POR_FASE: Record<Exclude<FaseIncidente, "CERRADO">, PesosZona> = {
  AGUDA: { impactoEvento: 0.5, amenaza: 0.2, exposicion: 0.2, ipm: 0.1 },
  RECUPERACION: { ipm: 0.4, impactoEvento: 0.2, exposicion: 0.2, amenaza: 0.2 },
};

export interface EntradaIndiceZona {
  codMpio: string;
  fase: Exclude<FaseIncidente, "CERRADO">;
  capas: CapasZona;
  /**
   * Qué capas tienen DATO real (las demás se ignoran y los pesos se RENORMALIZAN sobre estas).
   * Evita que capas en 0 por falta de datos colapsen el índice (una zona muy impactada marcaría
   * bajo solo porque aún no hay IPM/amenaza). Con una sola capa conocida, el índice = esa capa.
   */
  capasConocidas: (keyof CapasZona)[];
  /** Nº de personas agregadas que sustentan la señal (para supresión small-cell). */
  soporteMuestral: number;
}

export interface ResultadoIndiceZona {
  codMpio: string;
  indice: number; // 0..1
  capas: CapasZona;
  pesos: PesosZona;
  /** true si el soporte muestral es suficiente para publicar a nivel fino. */
  publicable: boolean;
}

/**
 * Función PURA: calcula el índice ponderado por fase. Sin IO → testeable directo.
 * Contrato aquí; implementación en F4 (core/zones/indice.ts).
 */
export type CalcularIndiceZona = (
  entrada: EntradaIndiceZona,
  umbralSmallCell: number,
) => ResultadoIndiceZona;
