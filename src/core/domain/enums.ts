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
