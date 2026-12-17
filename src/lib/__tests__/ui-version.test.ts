import { afterEach, describe, expect, it, vi } from "vitest";
import { validarEnv } from "../env";

const base = { DATABASE_URL: "postgresql://u:p@localhost/db", NODE_ENV: "test" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("PUENTE_UI en validarEnv", () => {
  it("ausente o vacía cae a v1 (el default no cambia nada existente)", () => {
    expect(validarEnv(base).PUENTE_UI).toBe("v1");
    expect(validarEnv({ ...base, PUENTE_UI: "" }).PUENTE_UI).toBe("v1");
  });

  it.each(["v1", "v2"] as const)("acepta %s", (v) => {
    expect(validarEnv({ ...base, PUENTE_UI: v }).PUENTE_UI).toBe(v);
  });

  it.each(["V2", "2", "dos", "v3"])("un valor desconocido (%s) falla al arrancar nombrando la variable", (v) => {
    expect(() => validarEnv({ ...base, PUENTE_UI: v })).toThrow(/PUENTE_UI/);
  });
});

describe("ui-version", () => {
  it("por defecto es v1", async () => {
    vi.stubEnv("PUENTE_UI", "");
    vi.resetModules();
    const { versionUi, esUiV2 } = await import("../ui-version");
    expect(versionUi()).toBe("v1");
    expect(esUiV2()).toBe(false);
  });

  it("PUENTE_UI=v2 activa el rediseño", async () => {
    vi.stubEnv("PUENTE_UI", "v2");
    vi.resetModules();
    const { versionUi, esUiV2 } = await import("../ui-version");
    expect(versionUi()).toBe("v2");
    expect(esUiV2()).toBe(true);
  });
});
