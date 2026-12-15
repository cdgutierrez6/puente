import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { calcularIndiceZona } from "../indice";
import type { CapasZona, EntradaIndiceZona } from "../contract";

/**
 * El índice es una media ponderada y renormalizada de capas 0..1: debe quedar en [0,1], no
 * decrecer al subir una capa conocida y no depender de las capas sin dato.
 */
const NUM_RUNS = 100;
const NOMBRES: (keyof CapasZona)[] = ["ipm", "amenaza", "exposicion", "impactoEvento"];
const unidad = fc.double({ min: 0, max: 1, noNaN: true });
const capas: fc.Arbitrary<CapasZona> = fc.record({ ipm: unidad, amenaza: unidad, exposicion: unidad, impactoEvento: unidad });
const fase = fc.constantFrom("AGUDA" as const, "RECUPERACION" as const);
const conocidas = fc.subarray(NOMBRES, { minLength: 1 });
const entrada: fc.Arbitrary<EntradaIndiceZona> = fc.record({
  codMpio: fc.constant("05001"),
  fase,
  capas,
  capasConocidas: conocidas,
  soporteMuestral: fc.integer({ min: 0, max: 100 }),
});
const K = 5;

describe("calcularIndiceZona — propiedades", () => {
  it("el índice está en [0,1], aun con capas fuera de rango (se recortan)", () => {
    const fueraDeRango = fc.double({ min: -5, max: 5, noNaN: true });
    fc.assert(
      fc.property(
        entrada,
        fc.record({ ipm: fueraDeRango, amenaza: fueraDeRango, exposicion: fueraDeRango, impactoEvento: fueraDeRango }),
        (e, raras) => {
          for (const c of [e.capas, raras]) {
            const { indice } = calcularIndiceZona({ ...e, capas: c }, K);
            expect(indice).toBeGreaterThanOrEqual(0);
            expect(indice).toBeLessThanOrEqual(1 + 1e-12);
          }
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it("es monótono por factor: subir una capa conocida nunca baja el índice", () => {
    fc.assert(
      fc.property(entrada, fc.constantFrom(...NOMBRES), unidad, (e, capa, otro) => {
        fc.pre(e.capasConocidas.includes(capa));
        const [bajo, alto] = e.capas[capa] <= otro ? [e.capas[capa], otro] : [otro, e.capas[capa]];
        const a = calcularIndiceZona({ ...e, capas: { ...e.capas, [capa]: bajo } }, K).indice;
        const b = calcularIndiceZona({ ...e, capas: { ...e.capas, [capa]: alto } }, K).indice;
        expect(b).toBeGreaterThanOrEqual(a - 1e-12);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("una capa sin dato no influye: cambiar su valor no altera el índice", () => {
    fc.assert(
      fc.property(entrada, fc.constantFrom(...NOMBRES), unidad, (e, capa, valor) => {
        fc.pre(!e.capasConocidas.includes(capa));
        const a = calcularIndiceZona(e, K).indice;
        const b = calcularIndiceZona({ ...e, capas: { ...e.capas, [capa]: valor } }, K).indice;
        expect(b).toBe(a);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("los pesos efectivos suman 1 sobre las conocidas y 0 fuera de ellas", () => {
    fc.assert(
      fc.property(entrada, (e) => {
        const { pesos } = calcularIndiceZona(e, K);
        const suma = NOMBRES.reduce((acc, n) => acc + pesos[n], 0);
        expect(suma).toBeCloseTo(1, 9);
        for (const n of NOMBRES) if (!e.capasConocidas.includes(n)) expect(pesos[n]).toBe(0);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("si todas las capas valen v, el índice es v; y publicable <=> soporte >= umbral", () => {
    fc.assert(
      fc.property(entrada, unidad, fc.integer({ min: 1, max: 20 }), (e, v, umbral) => {
        const plano = { ...e, capas: { ipm: v, amenaza: v, exposicion: v, impactoEvento: v } };
        const r = calcularIndiceZona(plano, umbral);
        expect(r.indice).toBeCloseTo(v, 9);
        expect(r.publicable).toBe(e.soporteMuestral >= umbral);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
