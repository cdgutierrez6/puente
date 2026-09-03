import type { CalcularIndiceZona, CapasZona } from "./contract";
import { PESOS_POR_FASE } from "./contract";

/**
 * Cálculo PURO del índice de vulnerabilidad por zona, FASE-CONSCIENTE (PLAN.md §5).
 * La IA/heurística no decide: es una suma ponderada AUDITABLE de capas 0..1 con pesos por fase.
 * En AGUDA el impacto del evento domina (un municipio acomodado arrasado no queda debajo por su
 * bajo IPM); en RECUPERACION sube la vulnerabilidad estructural. Los pesos se persisten con el
 * resultado. Supresión small-cell: no se marca publicable por debajo del soporte muestral.
 */
const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);

export const calcularIndiceZona: CalcularIndiceZona = (entrada, umbralSmallCell) => {
  const pesos = PESOS_POR_FASE[entrada.fase];
  const capas = entrada.capas;

  const indice = (Object.keys(pesos) as (keyof CapasZona)[]).reduce(
    (acc, capa) => acc + pesos[capa] * clamp01(capas[capa]),
    0,
  );

  return {
    codMpio: entrada.codMpio,
    indice,
    capas,
    pesos,
    publicable: entrada.soporteMuestral >= umbralSmallCell,
  };
};
