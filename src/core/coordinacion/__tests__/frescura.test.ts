import { describe, it, expect } from "vitest";
import { estaDesactualizado } from "../frescura";

describe("estaDesactualizado", () => {
  const ahora = new Date("2026-09-03T12:00:00Z");

  it("null nunca está desactualizado", () => {
    expect(estaDesactualizado(null, ahora)).toBe(false);
  });
  it("caducaEn en el pasado → desactualizado", () => {
    expect(estaDesactualizado(new Date(ahora.getTime() - 1000), ahora)).toBe(true);
  });
  it("caducaEn en el futuro → fresco", () => {
    expect(estaDesactualizado(new Date(ahora.getTime() + 1000), ahora)).toBe(false);
  });
});
