import { describe, it, expect } from "vitest";
import { calcularIndiceZona } from "../indice";
import type { CapasZona } from "../contract";

const capas = (o: Partial<CapasZona>): CapasZona => ({ ipm: 0, amenaza: 0, exposicion: 0, impactoEvento: 0, ...o });
const TODAS: (keyof CapasZona)[] = ["ipm", "amenaza", "exposicion", "impactoEvento"];

describe("calcularIndiceZona — fase-consciente + renormalización", () => {
  it("con una sola capa conocida, el índice = esa capa (no se colapsa por las capas en 0)", () => {
    const r = calcularIndiceZona(
      {
        codMpio: "x",
        fase: "AGUDA",
        capas: capas({ impactoEvento: 0.8 }),
        capasConocidas: ["impactoEvento"],
        soporteMuestral: 10,
      },
      5,
    );
    expect(r.indice).toBeCloseTo(0.8, 6); // NO 0.4 (=0.5*0.8): se renormaliza a peso 1
    expect(r.pesos.impactoEvento).toBeCloseTo(1, 6);
  });

  it("AGUDA con IPM e impacto conocidos: bajo IPM pero alto impacto supera a pobre sin evento (hallazgo del juez)", () => {
    const conocidas: (keyof CapasZona)[] = ["ipm", "impactoEvento"];
    const acomodadoArrasado = calcularIndiceZona(
      { codMpio: "a", fase: "AGUDA", capas: capas({ ipm: 0, impactoEvento: 1 }), capasConocidas: conocidas, soporteMuestral: 10 },
      5,
    );
    const pobreSinEvento = calcularIndiceZona(
      { codMpio: "b", fase: "AGUDA", capas: capas({ ipm: 1, impactoEvento: 0 }), capasConocidas: conocidas, soporteMuestral: 10 },
      5,
    );
    expect(acomodadoArrasado.indice).toBeGreaterThan(pobreSinEvento.indice);
  });

  it("RECUPERACION: el IPM pesa más que en AGUDA (misma capa conocida)", () => {
    const conocidas: (keyof CapasZona)[] = ["ipm", "impactoEvento"];
    const enAguda = calcularIndiceZona({ codMpio: "z", fase: "AGUDA", capas: capas({ ipm: 1 }), capasConocidas: conocidas, soporteMuestral: 10 }, 5);
    const enRecup = calcularIndiceZona({ codMpio: "z", fase: "RECUPERACION", capas: capas({ ipm: 1 }), capasConocidas: conocidas, soporteMuestral: 10 }, 5);
    expect(enRecup.indice).toBeGreaterThan(enAguda.indice);
  });

  it("índice en [0,1] con todas las capas conocidas y clamp de valores fuera de rango", () => {
    const r = calcularIndiceZona(
      { codMpio: "x", fase: "AGUDA", capas: capas({ impactoEvento: 5, ipm: -3, amenaza: 0.5, exposicion: 0.5 }), capasConocidas: TODAS, soporteMuestral: 10 },
      5,
    );
    expect(r.indice).toBeLessThanOrEqual(1);
    expect(r.indice).toBeGreaterThanOrEqual(0);
  });

  it("supresión small-cell: soporte < umbral → no publicable", () => {
    const base = { codMpio: "s", fase: "AGUDA" as const, capas: capas({}), capasConocidas: ["impactoEvento"] as (keyof CapasZona)[] };
    expect(calcularIndiceZona({ ...base, soporteMuestral: 3 }, 5).publicable).toBe(false);
    expect(calcularIndiceZona({ ...base, soporteMuestral: 5 }, 5).publicable).toBe(true);
  });
});
