import { describe, it, expect } from "vitest";
import { DATOS_ZONA_BASE, validarZonaBase } from "../datos-base";

describe("validarZonaBase — invariantes de las capas estructurales", () => {
  it("los datos sembrados cumplen los invariantes (codMpio 5 dígitos, ipm/amenaza en [0,1])", () => {
    expect(() => validarZonaBase(DATOS_ZONA_BASE)).not.toThrow();
    expect(DATOS_ZONA_BASE.length).toBeGreaterThanOrEqual(17);
    // Pereira presente con su IPM real.
    expect(DATOS_ZONA_BASE.find((d) => d.codMpio === "66001")?.ipm).toBeCloseTo(0.151, 6);
  });

  it("rechaza ipm fuera de [0,1]", () => {
    expect(() => validarZonaBase([{ codMpio: "66001", nombre: "x", ipm: 6.25, amenaza: 0.5 }])).toThrow(/ipm/);
  });

  it("rechaza amenaza fuera de [0,1]", () => {
    expect(() => validarZonaBase([{ codMpio: "66001", nombre: "x", ipm: 0.5, amenaza: 1.5 }])).toThrow(/amenaza/);
  });

  it("rechaza codMpio con formato inválido", () => {
    expect(() => validarZonaBase([{ codMpio: "660", nombre: "x", ipm: 0.5, amenaza: 0.5 }])).toThrow(/codMpio/);
  });
});
