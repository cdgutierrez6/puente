import { describe, it, expect } from "vitest";
import { esAdm1Valido, esVersionValida, normalizarPais } from "../rutas";
import { CACHE_INMUTABLE, CACHE_CORTO, cacheControlDatos } from "../cache";

describe("segmentos de URL", () => {
  it("país: ISO alfa-2, tolerante a minúsculas", () => {
    expect(normalizarPais("co")).toBe("CO");
    for (const mal of ["COL", "C", "..", "C0", "%2e%2e", ""]) expect(normalizarPais(mal)).toBeNull();
  });
  it("ADM1 y versión: lista blanca, sin separadores ni puntos dobles", () => {
    expect(esAdm1Valido("05")).toBe(true);
    for (const mal of ["../x", "a/b", "a.b", "", "x".repeat(17)]) expect(esAdm1Valido(mal)).toBe(false);
    expect(esVersionValida("2026-12-15")).toBe(true);
    for (const mal of ["..", "a..b", "/etc", "", "-x"]) expect(esVersionValida(mal)).toBe(false);
  });
});

describe("política de caché", () => {
  it("inmutable solo si la versión pedida es la vigente", () => {
    expect(cacheControlDatos("v1", "v1")).toBe(CACHE_INMUTABLE);
    expect(cacheControlDatos(null, "v1")).toBe(CACHE_CORTO);
    expect(CACHE_INMUTABLE).toContain("immutable");
  });
});
