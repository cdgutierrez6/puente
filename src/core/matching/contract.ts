import type { CategoriaNecesidad, NivelPrioridad } from "../domain/enums";

/**
 * CONTRATO del módulo core/matching.
 *
 * El match NO es automático: sugiere, un humano asigna (deconflicción > automatización).
 * El "match" real es un Reclamo (una org/voluntario reclama un item), ONLINE-ONLY,
 * con 1 reclamo ACTIVO por item garantizado por índice único parcial → sin doble despacho.
 * Este módulo solo produce SUGERENCIAS ordenadas para el coordinador.
 */

export interface ItemAbierto {
  itemId: string;
  categoria: CategoriaNecesidad;
  codMpio: string;
  prioridad: number;
  prioridadNivel: NivelPrioridad;
  lastVerifiedAt: Date | null;
}

export interface CapacidadAyuda {
  organizacionId: string | null;
  usuarioId: string | null;
  categorias: CategoriaNecesidad[];
  zonaCodMpio: string[];
}

export interface SugerenciaMatch {
  itemId: string;
  ayudante: CapacidadAyuda;
  /** Score de ajuste (categoría + zona + urgencia + frescura). Explicable, no caja negra. */
  score: number;
  razones: string[];
}

/**
 * Puerto de sugerencia de matches. Determinista sobre las entradas → testeable sin IO.
 */
export interface MotorMatching {
  sugerir(items: ItemAbierto[], capacidades: CapacidadAyuda[]): SugerenciaMatch[];
}
