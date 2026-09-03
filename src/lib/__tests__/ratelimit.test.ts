import { describe, it, expect, beforeEach } from "vitest";
import { chequearLimite, _resetLimites } from "../ratelimit";

describe("rate limiter de ventana fija", () => {
  beforeEach(() => _resetLimites());

  it("permite hasta el máximo y luego bloquea", () => {
    const ahora = 1_000_000;
    for (let i = 0; i < 3; i++) {
      expect(chequearLimite("ip", 3, 60_000, ahora).permitido).toBe(true);
    }
    const bloqueado = chequearLimite("ip", 3, 60_000, ahora);
    expect(bloqueado.permitido).toBe(false);
    expect(bloqueado.restantes).toBe(0);
  });

  it("reinicia al pasar la ventana", () => {
    const t0 = 1_000_000;
    chequearLimite("ip", 1, 60_000, t0);
    expect(chequearLimite("ip", 1, 60_000, t0).permitido).toBe(false);
    expect(chequearLimite("ip", 1, 60_000, t0 + 60_001).permitido).toBe(true);
  });

  it("aísla por clave", () => {
    const ahora = 1_000_000;
    chequearLimite("ip-a", 1, 60_000, ahora);
    expect(chequearLimite("ip-b", 1, 60_000, ahora).permitido).toBe(true);
  });
});
