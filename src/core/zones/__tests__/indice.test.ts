import { describe, it, expect } from "vitest";
import { calcularIndiceZona } from "../indice";
import type { CapasZona } from "../contract";

const capas = (o: Partial<CapasZona>): CapasZona => ({ ipm: 0, amenaza: 0, exposicion: 0, impactoEvento: 0, ...o });

describe("calcularIndiceZona — fase-consciente", () => {
  it("índice en [0,1] y usa los pesos de la fase", () => {
    const r = calcularIndiceZona(
      { codMpio: "05001", fase: "AGUDA", capas: capas({ impactoEvento: 1 }), soporteMuestral: 10 },
      5,
    );
    expect(r.indice).toBeCloseTo(0.5, 6); // peso impactoEvento en AGUDA = 0.5
    expect(r.pesos.impactoEvento).toBe(0.5);
  });

  it("AGUDA: un municipio de bajo IPM pero ALTO impacto supera a uno pobre sin impacto (hallazgo del juez)", () => {
    const acomodadoArrasado = calcularIndiceZona(
      { codMpio: "a", fase: "AGUDA", capas: capas({ ipm: 0, impactoEvento: 1, amenaza: 0.5 }), soporteMuestral: 10 },
      5,
    );
    const pobreSinEvento = calcularIndiceZona(
      { codMpio: "b", fase: "AGUDA", capas: capas({ ipm: 1, impactoEvento: 0 }), soporteMuestral: 10 },
      5,
    );
    expect(acomodadoArrasado.indice).toBeGreaterThan(pobreSinEvento.indice);
  });

  it("RECUPERACION: la vulnerabilidad estructural (IPM) pesa más que en AGUDA", () => {
    const enAguda = calcularIndiceZona({ codMpio: "z", fase: "AGUDA", capas: capas({ ipm: 1 }), soporteMuestral: 10 }, 5);
    const enRecup = calcularIndiceZona({ codMpio: "z", fase: "RECUPERACION", capas: capas({ ipm: 1 }), soporteMuestral: 10 }, 5);
    expect(enRecup.indice).toBeGreaterThan(enAguda.indice);
  });

  it("clamp: capas fuera de [0,1] no rompen el índice", () => {
    const r = calcularIndiceZona(
      { codMpio: "x", fase: "AGUDA", capas: capas({ impactoEvento: 5, ipm: -3 }), soporteMuestral: 10 },
      5,
    );
    expect(r.indice).toBeLessThanOrEqual(1);
    expect(r.indice).toBeGreaterThanOrEqual(0);
  });

  it("supresión small-cell: soporte < umbral → no publicable", () => {
    expect(calcularIndiceZona({ codMpio: "s", fase: "AGUDA", capas: capas({}), soporteMuestral: 3 }, 5).publicable).toBe(false);
    expect(calcularIndiceZona({ codMpio: "s", fase: "AGUDA", capas: capas({}), soporteMuestral: 5 }, 5).publicable).toBe(true);
  });
});
