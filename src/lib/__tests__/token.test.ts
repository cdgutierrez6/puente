import { describe, it, expect } from "vitest";
import { generarToken, hashToken } from "../token";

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
