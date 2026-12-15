import { describe, it, expect } from "vitest";
import { authConfig, SESION_MAX_AGE_SEGUNDOS, SESION_UPDATE_AGE_SEGUNDOS } from "../auth.config";

describe("authConfig: vida del JWT", () => {
  it("maxAge entre 8 y 12 h", () => {
    expect(authConfig.session.maxAge).toBe(SESION_MAX_AGE_SEGUNDOS);
    expect(SESION_MAX_AGE_SEGUNDOS).toBeGreaterThanOrEqual(8 * 3600);
    expect(SESION_MAX_AGE_SEGUNDOS).toBeLessThanOrEqual(12 * 3600);
  });

  it("updateAge de 1 h", () => {
    expect(authConfig.session.updateAge).toBe(SESION_UPDATE_AGE_SEGUNDOS);
    expect(SESION_UPDATE_AGE_SEGUNDOS).toBe(3600);
  });

  it("sigue siendo estrategia JWT (edge-safe)", () => {
    expect(authConfig.session.strategy).toBe("jwt");
  });
});

describe("authConfig.authorized (primera barrera en el proxy)", () => {
  const authorized = authConfig.callbacks.authorized as (a: unknown) => boolean;
  const req = (path: string) => ({ nextUrl: { pathname: path } });

  it("/panel exige rol de operación; PUBLICO y rol ausente no entran", () => {
    expect(authorized({ auth: { user: { rol: "VOLUNTARIO" } }, request: req("/panel") })).toBe(true);
    expect(authorized({ auth: { user: { rol: "PUBLICO" } }, request: req("/panel") })).toBe(false);
    expect(authorized({ auth: { user: {} }, request: req("/panel/zonas") })).toBe(false);
    expect(authorized({ auth: null, request: req("/panel") })).toBe(false);
  });

  it("rutas públicas pasan", () => {
    expect(authorized({ auth: null, request: req("/mapa") })).toBe(true);
  });
});
