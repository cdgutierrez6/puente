import { describe, it, expect } from "vitest";
import { horaRelativa } from "../hora-relativa";

const AHORA = new Date("2026-12-15T12:00:00Z");
const hace = (ms: number) => new Date(AHORA.getTime() - ms);
const MIN = 60_000;
const H = 60 * MIN;
const D = 24 * H;

describe("horaRelativa", () => {
  it.each([
    [10_000, "ahora mismo"],
    [44_000, "ahora mismo"],
    [60_000, "hace 1 min"],
    [5 * MIN, "hace 5 min"],
    [59 * MIN, "hace 59 min"],
    [2 * H, "hace 2 h"],
    [23 * H, "hace 23 h"],
    [D, "hace 1 día"],
    [3 * D, "hace 3 días"],
  ])("hace %i ms -> %s", (ms, esperado) => {
    expect(horaRelativa(hace(ms), AHORA)).toBe(esperado);
  });

  it("una fecha futura (reloj desfasado) se muestra como ahora mismo", () => {
    expect(horaRelativa(new Date(AHORA.getTime() + 5 * MIN), AHORA)).toBe("ahora mismo");
  });

  it("pasada una semana muestra fecha, no 'hace N días'", () => {
    expect(horaRelativa(hace(10 * D), AHORA)).not.toMatch(/^hace/);
  });
});
