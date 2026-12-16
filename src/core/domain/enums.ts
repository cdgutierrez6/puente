/**
 * Enums canónicas del dominio (framework-puras, sin importar Prisma).
 *
 * FUENTE ÚNICA DE VERDAD de los valores. El schema Prisma DEBE usar strings idénticos.
 * Un test de assignability (src/core/domain/__tests__/enums-prisma-parity) guarda la
 * deriva contra los enums generados por Prisma (invariante frágil → test, REGLA #9).
 */

export const CATEGORIAS_NECESIDAD = [
  "RESCATE_BUSQUEDA",
  "MEDICO",
  "AGUA_POTABLE",
  "ALIMENTOS",
  "REFUGIO",
  "HIGIENE",
  "COMUNICACION",
  "OTROS",
] as const;
export type CategoriaNecesidad = (typeof CATEGORIAS_NECESIDAD)[number];

export const NIVELES_URGENCIA = [
  "CRITICO_VIDA",
  "URGENTE",
  "MODERADO",
  "INFORMATIVO",
] as const;
export type NivelUrgencia = (typeof NIVELES_URGENCIA)[number];

export const NIVELES_PRIORIDAD = ["CRITICO", "ALTO", "MEDIO", "INFORMATIVO"] as const;
export type NivelPrioridad = (typeof NIVELES_PRIORIDAD)[number];

export const FUENTES_TRIAGE = ["IA", "REGLAS"] as const;
export type FuenteTriage = (typeof FUENTES_TRIAGE)[number];

export const CONFIANZAS_TRIAGE = ["BAJA", "MEDIA", "ALTA"] as const;
export type ConfianzaTriage = (typeof CONFIANZAS_TRIAGE)[number];

export const VIAS_INTAKE = ["AUTO_REPORTE", "TERCERO"] as const;
export type ViaIntake = (typeof VIAS_INTAKE)[number];

export const BASES_LICITUD = ["CONSENTIMIENTO", "INTERES_VITAL"] as const;
export type BaseLicitud = (typeof BASES_LICITUD)[number];

export const CANALES_REPORTE = ["WEB", "WHATSAPP", "SMS"] as const;
export type CanalReporte = (typeof CANALES_REPORTE)[number];

export const FASES_INCIDENTE = ["AGUDA", "RECUPERACION", "CERRADO"] as const;
export type FaseIncidente = (typeof FASES_INCIDENTE)[number];

/**
 * Tipos de incidente. Espejo del enum `TipoIncidente` de Prisma (hoy 5 valores).
 * Cuando una migración añada valores (M3a), se añaden aquí EN EL MISMO cambio:
 * el test de paridad rompe la build si uno de los dos lados se queda atrás.
 */
export const TIPOS_INCIDENTE = [
  "SISMO",
  "INUNDACION",
  "DESLIZAMIENTO",
  "INCENDIO",
  "OTRO",
] as const;
export type TipoIncidente = (typeof TIPOS_INCIDENTE)[number];

// ── Relay MEDIADO (último metro): conversación proxy org↔víctima ──
// El canal del hilo REUSA CanalReporte (WEB|WHATSAPP|SMS) — una sola fuente de verdad.
export const RELAY_ESTADOS = ["ABIERTA", "CERRADA", "EXPIRADA"] as const;
export type RelayEstado = (typeof RELAY_ESTADOS)[number];

export const RELAY_EMISORES = ["ORG", "VICTIMA", "SISTEMA"] as const;
export type RelayEmisor = (typeof RELAY_EMISORES)[number];

export const RELAY_ENTREGAS = ["PENDIENTE", "ENTREGADO", "FALLIDO"] as const;
export type RelayEntrega = (typeof RELAY_ENTREGAS)[number];

/** Banderas de vulnerabilidad — multiplicadores de prioridad (estándares Sphere). */
export interface FlagsVulnerabilidad {
  ninos: boolean;
  adultosMayores: boolean;
  discapacidad: boolean;
  embarazadas: boolean;
  heridos: boolean;
  atrapados: boolean;
}

export const FLAGS_VULNERABILIDAD_VACIAS: FlagsVulnerabilidad = {
  ninos: false,
  adultosMayores: false,
  discapacidad: false,
  embarazadas: false,
  heridos: false,
  atrapados: false,
};
