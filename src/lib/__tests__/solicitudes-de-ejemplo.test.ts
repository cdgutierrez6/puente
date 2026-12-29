import { beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ actual: {} as Record<string, string | boolean | undefined> }));
vi.mock("@/lib/env", () => ({ getServerEnv: () => env.actual }));

import { recibeSolicitudesDeEjemplo } from "@/lib/modo";

const completo = { PUENTE_MODO: "demo", PUENTE_SOLICITUDES_FICTICIAS: true, CRON_SECRET: "s".repeat(32), DEMO_COORD_PASSWORD: "p".repeat(12) };

beforeEach(() => {
  env.actual = { ...completo };
});

describe("recibeSolicitudesDeEjemplo (falla cerrado)", () => {
  it("con el reinicio diario configurado, sí", () => expect(recibeSolicitudesDeEjemplo()).toBe(true));

  it.each([false, undefined])("sin la activación explícita (%s) no, aunque el reinicio esté configurado", (v) => {
    env.actual.PUENTE_SOLICITUDES_FICTICIAS = v;
    expect(recibeSolicitudesDeEjemplo()).toBe(false);
  });

  it.each(["CRON_SECRET", "DEMO_COORD_PASSWORD"])("sin %s el reinicio no puede borrar: no", (nombre) => {
    env.actual[nombre] = undefined;
    expect(recibeSolicitudesDeEjemplo()).toBe(false);
  });

  it.each(["piloto", "produccion"])("en %s no hay solicitudes de ejemplo", (modo) => {
    env.actual.PUENTE_MODO = modo;
    expect(recibeSolicitudesDeEjemplo()).toBe(false);
  });
});
