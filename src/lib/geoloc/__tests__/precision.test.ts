import { describe, it, expect } from "vitest";
import {
  clasificarPrecision,
  politicaDeUso,
  radioParaMostrarM,
  UMBRAL_APROXIMADA_M,
  UMBRAL_PRECISA_M,
} from "../precision";

describe("umbrales de precisión (50 / 500 m)", () => {
  it("constantes acordadas", () => {
    expect(UMBRAL_PRECISA_M).toBe(50);
    expect(UMBRAL_APROXIMADA_M).toBe(500);
  });

  it.each([
    [0, "precisa"],
    [10, "precisa"],
    [50, "precisa"], // frontera inclusiva
    [50.01, "aproximada"],
    [200, "aproximada"],
    [500, "aproximada"], // frontera inclusiva
    [500.01, "insuficiente"],
    [5000, "insuficiente"],
  ])("accuracy %s m -> %s", (m, nivel) => {
    expect(clasificarPrecision(m)).toBe(nivel);
  });

  it.each([undefined, null, NaN, Infinity, -1])("dato inválido %s -> insuficiente", (v) => {
    expect(clasificarPrecision(v as number | null | undefined)).toBe("insuficiente");
  });
});

describe("política de uso", () => {
  it("jamás hay pin sin radio", () => {
    for (const n of ["precisa", "aproximada", "insuficiente"] as const) {
      const p = politicaDeUso(n);
      if (p.mostrarPin) expect(p.mostrarRadio).toBe(true);
    }
  });
  it("aproximada pide confirmar; insuficiente no hay pin y cae a selects", () => {
    expect(politicaDeUso("aproximada").pedirConfirmacion).toBe(true);
    expect(politicaDeUso("insuficiente")).toMatchObject({ mostrarPin: false, caerASelects: true });
    expect(politicaDeUso("precisa").caerASelects).toBe(false);
  });
});

describe("radio mostrado", () => {
  it("redondea hacia arriba, nunca promete más precisión", () => {
    expect(radioParaMostrarM(12.1)).toBe(13);
    expect(radioParaMostrarM(50)).toBe(50);
  });
});
