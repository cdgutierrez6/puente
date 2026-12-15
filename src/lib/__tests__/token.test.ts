import { describe, it, expect } from "vitest";
import { generarToken, hashToken, derivarTokenSeguimiento } from "../token";

describe("token (magic-links)", () => {
  it("genera tokens únicos, URL-safe y de al menos 256 bits", () => {
    const a = generarToken();
    const b = generarToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43); // 32 bytes en base64url ≈ 43 chars
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("hashToken es determinista, sha256 hex, y NO es el token crudo", () => {
    const t = generarToken();
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toBe(t);
    expect(hashToken(t)).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("derivarTokenSeguimiento (token idempotente determinista)", () => {
  const SECRETO = "secreto-de-prueba-de-al-menos-16";
  const CLAVE = "clave-de-idempotencia-0123456789";

  it("es determinista, URL-safe y de 256 bits", () => {
    const a = derivarTokenSeguimiento(CLAVE, SECRETO);
    expect(a).toBe(derivarTokenSeguimiento(CLAVE, SECRETO));
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("cambia con la clave y con el secreto (rotar AUTH_SECRET invalida los tokens)", () => {
    const base = derivarTokenSeguimiento(CLAVE, SECRETO);
    expect(derivarTokenSeguimiento(`${CLAVE}x`, SECRETO)).not.toBe(base);
    expect(derivarTokenSeguimiento(CLAVE, `${SECRETO}x`)).not.toBe(base);
  });

  it("no revela la clave de idempotencia ni coincide con su hash", () => {
    const t = derivarTokenSeguimiento(CLAVE, SECRETO);
    expect(t).not.toContain(CLAVE);
    expect(t).not.toBe(hashToken(CLAVE));
  });

  it("rechaza un secreto trivial en vez de emitir tokens adivinables", () => {
    expect(() => derivarTokenSeguimiento(CLAVE, "corto")).toThrow(/secreto/);
  });
});
