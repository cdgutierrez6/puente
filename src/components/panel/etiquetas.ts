import type { EstadoItem, NivelPrioridad } from "@prisma/client";

/**
 * Vocabulario visible del panel: UNA sola fuente para listas, tablero y filtros, de modo que un
 * mismo estado nunca se llame distinto en dos pantallas.
 */

export const NIVELES_PRIORIDAD: readonly NivelPrioridad[] = ["CRITICO", "ALTO", "MEDIO", "INFORMATIVO"];

export const ETIQUETA_PRIORIDAD: Record<NivelPrioridad, string> = {
  CRITICO: "Crítico",
  ALTO: "Alto",
  MEDIO: "Medio",
  INFORMATIVO: "Informativo",
};

/** Estados operativos por los que se puede filtrar (los cuatro del tablero). */
export const ESTADOS_FILTRABLES: readonly EstadoItem[] = ["NUEVO", "ASIGNADO", "EN_PROGRESO", "RESUELTO"];

export const ETIQUETA_ESTADO: Record<EstadoItem, string> = {
  NUEVO: "Nuevo",
  ASIGNADO: "Asignado",
  EN_PROGRESO: "En progreso",
  RESUELTO: "Resuelto",
  DUPLICADO: "Duplicado",
  FUERA_ALCANCE: "Fuera de alcance",
  HECHO_POR_OTROS: "Hecho por otros",
  NO_COMPLETADO: "No completado",
  YA_NO_NECESARIO: "Ya no necesario",
};

/** "AGUA_POTABLE" → "agua potable". */
export function etiquetaCategoria(categoria: string): string {
  return categoria.toLowerCase().replace(/_/g, " ");
}
