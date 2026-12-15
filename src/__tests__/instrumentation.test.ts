import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("instrumentation.register", () => {
  it("con runtime nodejs y env inválido, el arranque falla con mensaje legible", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("PUENTE_MODO", "produccion"); // exige claves/cron que no están
    vi.resetModules();
    const { register } = await import("../instrumentation");
    await expect(register()).rejects.toThrow(/Configuración de entorno inválida[\s\S]*CRON_SECRET/);
  });

  it("con runtime edge no valida nada", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    vi.stubEnv("PUENTE_MODO", "produccion");
    vi.resetModules();
    const { register } = await import("../instrumentation");
    await expect(register()).resolves.toBeUndefined();
  });

  it("con runtime nodejs y env válido (demo) no lanza", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("PUENTE_MODO", "demo");
    vi.resetModules();
    const { register } = await import("../instrumentation");
    await expect(register()).resolves.toBeUndefined();
  });
});
