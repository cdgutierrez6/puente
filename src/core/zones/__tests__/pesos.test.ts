import { describe, it, expect } from "vitest";
import { PESOS_POR_FASE } from "../contract";

/**
 * Invariantes del índice de zona FASE-CONSCIENTE (hallazgo #4 del juez convertido en test).
 * Estos tests impiden que un refactor futuro deje que la pobreza crónica (IPM) desprioritice
 * un municipio acomodado ARRASADO por el evento durante la fase aguda.
 */
describe("PESOS_POR_FASE — invariantes del índice de zona", () => {
  it("cada set de pesos suma exactamente 1", () => {
    for (const [fase, pesos] of Object.entries(PESOS_POR_FASE)) {
      const suma = Object.values(pesos).reduce((a, b) => a + b, 0);
      expect(suma, `los pesos de la fase ${fase} deben sumar 1`).toBeCloseTo(1, 6);
    }
  });

  it("en fase AGUDA el impacto del evento es el peso DOMINANTE", () => {
    const { impactoEvento, ipm, amenaza, exposicion } = PESOS_POR_FASE.AGUDA;
    expect(impactoEvento).toBeGreaterThan(ipm);
    expect(impactoEvento).toBeGreaterThan(amenaza);
    expect(impactoEvento).toBeGreaterThan(exposicion);
  });

  it("en fase AGUDA la pobreza crónica (IPM) NO puede ser el peso dominante", () => {
    const { ipm, impactoEvento, amenaza, exposicion } = PESOS_POR_FASE.AGUDA;
    const maxOtros = Math.max(impactoEvento, amenaza, exposicion);
    expect(ipm).toBeLessThan(maxOtros);
  });

  it("en RECUPERACION la vulnerabilidad estructural (IPM) gana peso frente a la fase aguda", () => {
    expect(PESOS_POR_FASE.RECUPERACION.ipm).toBeGreaterThan(PESOS_POR_FASE.AGUDA.ipm);
  });
});
