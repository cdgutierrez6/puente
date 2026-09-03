import type {
  CategoriaNecesidad,
  NivelUrgencia,
  NivelPrioridad,
  FuenteTriage,
  ConfianzaTriage,
  CanalReporte,
  FlagsVulnerabilidad,
} from "../domain/enums";

/**
 * CONTRATO del módulo core/triage.
 *
 * Responsabilidad ÚNICA: clasificar + extraer estructura de una solicitud en texto libre.
 * NO geocodifica, NO deduplica, NO despacha. La prioridad se calcula aparte con una
 * función PURA y determinista (ver `calcularPrioridad`) — la IA clasifica, el código prioriza.
 *
 * Dos implementaciones detrás del mismo puerto:
 *  - IA (Claude Haiku, tool use forzado con JSON garantizado).
 *  - REGLAS (fallback determinista por léxico) cuando la API no está disponible.
 * El orquestador (application) elige y NUNCA deja caer una solicitud (circuit-breaker + cola).
 */

export interface EntradaTriage {
  /** Texto libre del ciudadano (puede traer ruido de transcripción de voz). PII potencial. */
  texto: string;
  canal: CanalReporte;
  /** Ubicación tal como la escribió el usuario (NO se geocodifica aquí). */
  ubicacionTexto?: string;
}

export interface ResultadoTriage {
  categoriaPrimaria: CategoriaNecesidad;
  categoriasSecundarias: CategoriaNecesidad[];
  urgencia: NivelUrgencia;
  ubicacionTexto: string | null;
  numeroPersonas: number | null;
  flags: FlagsVulnerabilidad;
  /** Autorreporte del modelo; SOLO para enrutar a revisión humana, nunca como verdad. */
  confianza: ConfianzaTriage;
  /** Resumen normalizado de una línea, SIN PII, para la UI de coordinación. */
  resumen: string;
  /** Procedencia: IA o REGLAS. Trazabilidad obligatoria. */
  fuente: FuenteTriage;
}

/**
 * Puerto (interface) — Clean Architecture. La app depende de esto, no de Claude ni de reglas.
 */
export interface MotorTriage {
  clasificar(entrada: EntradaTriage): Promise<ResultadoTriage>;
}

/**
 * Función PURA de priorización (determinista, auditable, testeable sin IO).
 * Combina START (urgencia) × categoría × flags de vulnerabilidad (Sphere) × nº personas.
 * Devuelve un score entero para ordenar + el nivel discreto para la UI.
 * Contrato aquí; implementación en F1 (core/triage/prioridad.ts).
 */
export type CalcularPrioridad = (r: ResultadoTriage) => {
  score: number;
  nivel: NivelPrioridad;
};
