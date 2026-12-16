import { describe, it, expect } from "vitest";
import { construirRuta, nivelDeRuta, padreDeRuta } from "../ruta";

describe("ruta geográfica", () => {
  it("construye de país a municipio", () => {
    expect(construirRuta("CO")).toBe("CO");
    expect(construirRuta("CO", "05", "05001")).toBe("CO/05/05001");
  });

  it("el nivel es el número de separadores (lo mismo que exige el CHECK de la migración)", () => {
    expect(nivelDeRuta("CO")).toBe(0);
    expect(nivelDeRuta("CO/05")).toBe(1);
    expect(nivelDeRuta("CO/05/05001")).toBe(2);
  });

  it("el padre se obtiene quitando el último tramo; el país no tiene padre", () => {
    expect(padreDeRuta("CO/05/05001")).toBe("CO/05");
    expect(padreDeRuta("CO/05")).toBe("CO");
    expect(padreDeRuta("CO")).toBeNull();
  });

  it("rechaza país mal formado y códigos vacíos o con separador", () => {
    expect(() => construirRuta("co")).toThrow();
    expect(() => construirRuta("COL")).toThrow();
    expect(() => construirRuta("CO", "")).toThrow();
    expect(() => construirRuta("CO", "05/01")).toThrow();
  });
});
