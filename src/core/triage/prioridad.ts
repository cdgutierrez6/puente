import type { ResultadoTriage, CalcularPrioridad } from "./contract";
import type {
  CategoriaNecesidad,
  NivelUrgencia,
  NivelPrioridad,
  FlagsVulnerabilidad,
} from "../domain/enums";

/**
 * Priorización DETERMINISTA y AUDITABLE (la IA clasifica; ESTA función prioriza).
 *
 * Fundamento (PLAN.md §4): START (urgencia) como eje principal, con categoría, banderas de
 * vulnerabilidad (Sphere) y nº de personas como modificadores. Todos los pesos son constantes
 * nombradas y revisables — nada de números mágicos dispersos.
 *
 * Devuelve:
 *  - `nivel`: derivado de la urgencia con ESCALADO por vulnerabilidad (para la UI).
 *  - `score`: suma ponderada entera (para ordenar de forma estable dentro de un nivel).
 */

/** Base por urgencia (START: rojo/amarillo/verde). */
const PESO_URGENCIA: Record<NivelUrgencia, number> = {
  CRITICO_VIDA: 1000,
  URGENTE: 500,
  MODERADO: 200,
  INFORMATIVO: 50,
};

/** Peso por categoría de necesidad (rescate y médico pesan más). */
const PESO_CATEGORIA: Record<CategoriaNecesidad, number> = {
  RESCATE_BUSQUEDA: 300,
  MEDICO: 250,
  AGUA_POTABLE: 150,
  REFUGIO: 120,
  ALIMENTOS: 100,
  HIGIENE: 60,
  COMUNICACION: 40,
  OTROS: 10,
};

/** Bono por bandera de vulnerabilidad. Atrapados/heridos son crítico-vida. */
const PESO_FLAG: Record<keyof FlagsVulnerabilidad, number> = {
  atrapados: 200,
  heridos: 150,
  ninos: 80,
  embarazadas: 80,
  adultosMayores: 60,
  discapacidad: 60,
};

/** Techo del aporte por nº de personas: evita que una cifra grande tape a un caso crítico-vida. */
const MAX_BONO_PERSONAS = 100;
const PESO_POR_PERSONA = 2;

function bonoFlags(flags: FlagsVulnerabilidad): number {
  return (Object.keys(PESO_FLAG) as (keyof FlagsVulnerabilidad)[]).reduce(
    (acc, k) => acc + (flags[k] ? PESO_FLAG[k] : 0),
    0,
  );
}

function bonoPersonas(numeroPersonas: number | null): number {
  const n = numeroPersonas ?? 1;
  return Math.min(n, MAX_BONO_PERSONAS / PESO_POR_PERSONA) * PESO_POR_PERSONA;
}

/** true si hay alguna bandera de vulnerabilidad activa. */
function tieneVulnerabilidad(flags: FlagsVulnerabilidad): boolean {
  return Object.values(flags).some(Boolean);
}

/** true si hay una bandera de riesgo VITAL inmediato (atrapado o herido). */
function tieneRiesgoVital(flags: FlagsVulnerabilidad): boolean {
  return flags.atrapados || flags.heridos;
}

/**
 * Nivel de prioridad para la UI: se ancla en la urgencia (START) y ESCALA por vulnerabilidad.
 * Nunca DESescala: la urgencia marca el piso.
 */
function calcularNivel(urgencia: NivelUrgencia, flags: FlagsVulnerabilidad): NivelPrioridad {
  switch (urgencia) {
    case "CRITICO_VIDA":
      return "CRITICO";
    case "URGENTE":
      return tieneRiesgoVital(flags) ? "CRITICO" : "ALTO";
    case "MODERADO":
      return tieneVulnerabilidad(flags) ? "ALTO" : "MEDIO";
    case "INFORMATIVO":
      return tieneVulnerabilidad(flags) ? "MEDIO" : "INFORMATIVO";
  }
}

export const calcularPrioridad: CalcularPrioridad = (r: ResultadoTriage) => {
  const score =
    PESO_URGENCIA[r.urgencia] +
    PESO_CATEGORIA[r.categoriaPrimaria] +
    bonoFlags(r.flags) +
    bonoPersonas(r.numeroPersonas);

  return { score, nivel: calcularNivel(r.urgencia, r.flags) };
};
