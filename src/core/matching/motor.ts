import type {
  ItemAbierto,
  CapacidadAyuda,
  SugerenciaMatch,
  MotorMatching,
} from "./contract";
import type { NivelPrioridad } from "../domain/enums";

/**
 * Motor de sugerencias de match (determinista, sin IO → testeable).
 * SUGIERE; un humano asigna (deconflicción > automatización). El score es explicable
 * (categoría + zona + urgencia + frescura), no una caja negra.
 */

const PESO_PRIORIDAD: Record<NivelPrioridad, number> = {
  CRITICO: 100,
  ALTO: 60,
  MEDIO: 30,
  INFORMATIVO: 10,
};

const PESO_ZONA_EXACTA = 50;
const PESO_ZONA_AMPLIA = 20; // cubre todo el país (sin zona declarada)
const FRESCURA_HORAS = 72;

/** Bonus por frescura: 0..20 según cuán reciente sea la última verificación. */
function bonoFrescura(lastVerifiedAt: Date | null, ahora: Date): number {
  if (!lastVerifiedAt) return 10; // desconocida → neutro
  const horas = (ahora.getTime() - lastVerifiedAt.getTime()) / 3_600_000;
  if (horas <= 0) return 20;
  if (horas >= FRESCURA_HORAS) return 0;
  return Math.round(20 * (1 - horas / FRESCURA_HORAS));
}

function evaluar(
  item: ItemAbierto,
  cap: CapacidadAyuda,
  ahora: Date,
): SugerenciaMatch | null {
  // Requisito duro: la capacidad debe cubrir la categoría de la necesidad.
  if (!cap.categorias.includes(item.categoria)) return null;

  const cubreZona = cap.zonaCodMpio.length === 0 || cap.zonaCodMpio.includes(item.codMpio);
  if (!cubreZona) return null;

  const razones: string[] = [`cubre ${item.categoria.toLowerCase().replace(/_/g, " ")}`];

  const pesoZona = cap.zonaCodMpio.includes(item.codMpio) ? PESO_ZONA_EXACTA : PESO_ZONA_AMPLIA;
  razones.push(cap.zonaCodMpio.includes(item.codMpio) ? "zona exacta" : "cobertura amplia");

  const pesoPrioridad = PESO_PRIORIDAD[item.prioridadNivel];
  razones.push(`prioridad ${item.prioridadNivel.toLowerCase()}`);

  const frescura = bonoFrescura(item.lastVerifiedAt, ahora);

  return {
    itemId: item.itemId,
    ayudante: cap,
    score: pesoPrioridad + pesoZona + frescura,
    razones,
  };
}

export function crearMotorMatching(ahora: () => Date = () => new Date()): MotorMatching {
  return {
    sugerir(items: ItemAbierto[], capacidades: CapacidadAyuda[]): SugerenciaMatch[] {
      const now = ahora();
      const sugerencias: SugerenciaMatch[] = [];
      for (const item of items) {
        for (const cap of capacidades) {
          const s = evaluar(item, cap, now);
          if (s) sugerencias.push(s);
        }
      }
      // Orden estable: mayor score primero.
      return sugerencias.sort((a, b) => b.score - a.score);
    },
  };
}

export const motorMatching: MotorMatching = crearMotorMatching();
