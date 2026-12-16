import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("modo", () => {
  it("es demo por defecto", async () => {
    vi.stubEnv("PUENTE_MODO", "");
    vi.resetModules();
    const { modoActual, esModoDemo, recibeDatosReales } = await import("../modo");
    expect(modoActual()).toBe("demo");
    expect(esModoDemo()).toBe(true);
    expect(recibeDatosReales()).toBe(false);
  });

  it("piloto recibe datos reales", async () => {
    vi.stubEnv("PUENTE_MODO", "piloto");
    vi.stubEnv("DIRECT_URL", "postgresql://u:p@host/db");
    vi.stubEnv("CRON_SECRET", "c".repeat(32));
    vi.stubEnv("PII_ENC_KEYS", JSON.stringify({ k1: Buffer.alloc(32, 1).toString("base64") }));
    vi.stubEnv("PII_ENC_ACTIVE_KID", "k1");
    vi.stubEnv("TRIAGE_IA_AUTORIZADA", "false");
    vi.resetModules();
    const { esModoDemo, recibeDatosReales } = await import("../modo");
    expect(esModoDemo()).toBe(false);
    expect(recibeDatosReales()).toBe(true);
  });
});
