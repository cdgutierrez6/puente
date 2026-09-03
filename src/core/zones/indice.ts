import type { CalcularIndiceZona, CapasZona, PesosZona } from "./contract";
import { PESOS_POR_FASE } from "./contract";

/**
 * Cálculo PURO del índice de vulnerabilidad por zona, FASE-CONSCIENTE (PLAN.md §5).
 * Suma ponderada AUDITABLE de capas 0..1 con pesos por fase, RENORMALIZADA sobre las capas que
 * tienen dato real (`capasConocidas`). Así una capa en 0 por falta de datos no colapsa el índice.
 * En AGUDA el impacto del evento domina; en RECUPERACION sube la vulnerabilidad estructural.
 * Los pesos EFECTIVOS (renormalizados) se devuelven para auditoría. Supresión small-cell aparte.
 */
const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);

export const calcularIndiceZona: CalcularIndiceZona = (entrada, umbralSmallCell) => {
  const pesosFase = PESOS_POR_FASE[entrada.fase];
  const conocidas = entrada.capasConocidas;

  // Renormalizar los pesos sobre las capas conocidas (Σ pesos conocidos = 1).
  const sumaPesosConocidos = conocidas.reduce((acc, c) => acc + pesosFase[c], 0);

  const pesosEfectivos = {} as PesosZona;
  for (const capa of Object.keys(pesosFase) as (keyof CapasZona)[]) {
    pesosEfectivos[capa] =
      sumaPesosConocidos > 0 && conocidas.includes(capa) ? pesosFase[capa] / sumaPesosConocidos : 0;
  }

  const indice = conocidas.reduce(
    (acc, capa) => acc + pesosEfectivos[capa] * clamp01(entrada.capas[capa]),
    0,
  );

  return {
    codMpio: entrada.codMpio,
    indice,
    capas: entrada.capas,
    pesos: pesosEfectivos,
    publicable: entrada.soporteMuestral >= umbralSmallCell,
  };
};
