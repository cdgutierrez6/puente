import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

const SECRETO = "s".repeat(40);

const restablecer = vi.fn();
const esModoDemo = vi.fn();
const getServerEnv = vi.fn();

vi.mock("@/core/demo/sembrar", async (orig) => ({
  ...(await orig<typeof import("@/core/demo/sembrar")>()),
  restablecerDemo: (...a: unknown[]) => restablecer(...a),
}));
vi.mock("@/core/zones/computo", () => ({ computarIndicesZona: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@/lib/password", () => ({ hashearPassword: async () => "hash" }));
vi.mock("@/lib/modo", () => ({ esModoDemo: () => esModoDemo() }));
vi.mock("@/lib/env", () => ({ getServerEnv: () => getServerEnv() }));

import { IncidenteRealActivoError } from "@/core/demo/sembrar";
import { GET, maxDuration, runtime } from "../route";

const peticion = (authorization?: string) =>
  new Request("http://localhost/api/cron/reinicio-demo", {
    headers: { "x-vercel-id": "gru1::cron", ...(authorization ? { authorization } : {}) },
  });

const RESUMEN = { incidenteId: "i", casos: 40, items: 60, reclamosActivos: 1, hilos: 2, zonas: 8, casosEliminados: 7 };
const CLAVE_DEMO = "clave-demo-solo-para-la-prueba";

let lineasLog: string[];

beforeEach(() => {
  restablecer.mockReset().mockResolvedValue(RESUMEN);
  esModoDemo.mockReset().mockReturnValue(true);
  getServerEnv.mockReset().mockReturnValue({ CRON_SECRET: SECRETO, DEMO_COORD_PASSWORD: CLAVE_DEMO });
  lineasLog = [];
  const capturar = (l?: unknown) => void lineasLog.push(String(l));
  vi.spyOn(console, "log").mockImplementation(capturar);
  vi.spyOn(console, "warn").mockImplementation(capturar);
  vi.spyOn(console, "error").mockImplementation(capturar);
});
afterEach(() => vi.restoreAllMocks());

describe("GET /api/cron/reinicio-demo: fuera de demo", () => {
  it("404 y no restablece, ni siquiera con el secreto correcto", async () => {
    esModoDemo.mockReturnValue(false);
    const res = await GET(peticion(`Bearer ${SECRETO}`));
    expect(res.status).toBe(404);
    expect(restablecer).not.toHaveBeenCalled();
  });

  it("404 también sin credenciales: la ruta no revela que existe", async () => {
    esModoDemo.mockReturnValue(false);
    expect((await GET(peticion())).status).toBe(404);
    expect(restablecer).not.toHaveBeenCalled();
  });
});

describe("GET /api/cron/reinicio-demo: autenticación (en demo)", () => {
  it("401 sin header y no restablece", async () => {
    expect((await GET(peticion())).status).toBe(401);
    expect(restablecer).not.toHaveBeenCalled();
  });

  it.each([
    ["secreto erróneo", `Bearer ${"x".repeat(40)}`],
    ["sin prefijo Bearer", SECRETO],
    ["secreto como prefijo", `Bearer ${SECRETO}extra`],
  ])("401 con %s", async (_n, header) => {
    expect((await GET(peticion(header))).status).toBe(401);
    expect(restablecer).not.toHaveBeenCalled();
  });

  it("500 sin CRON_SECRET (falla cerrado), aun con un header cualquiera", async () => {
    getServerEnv.mockReturnValue({ CRON_SECRET: undefined, DEMO_COORD_PASSWORD: CLAVE_DEMO });
    for (const h of [undefined, "Bearer undefined", "Bearer "]) expect((await GET(peticion(h))).status).toBe(500);
    expect(restablecer).not.toHaveBeenCalled();
  });

  it("500 si el entorno es inválido", async () => {
    getServerEnv.mockImplementation(() => {
      throw new Error("Configuración inválida");
    });
    expect((await GET(peticion(`Bearer ${SECRETO}`))).status).toBe(500);
    expect(restablecer).not.toHaveBeenCalled();
  });
});

describe("GET /api/cron/reinicio-demo: ejecución", () => {
  it("200 con solo conteos, no-store", async () => {
    const res = await GET(peticion(`Bearer ${SECRETO}`));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ casosEliminados: 7, casos: 40 });
  });

  it("409 si hay un incidente real activo (no es avería: no se tocó nada)", async () => {
    restablecer.mockRejectedValue(new IncidenteRealActivoError());
    expect((await GET(peticion(`Bearer ${SECRETO}`))).status).toBe(409);
  });

  it("500 genérico sin filtrar mensaje, contraseña ni secreto", async () => {
    restablecer.mockRejectedValue(new Error(`falló con ${CLAVE_DEMO} y postgres://u:clave@host/db`));
    const res = await GET(peticion(`Bearer ${SECRETO}`));
    expect(res.status).toBe(500);
    const cuerpo = await res.text();
    for (const secreto of [SECRETO, CLAVE_DEMO]) {
      expect(cuerpo).not.toContain(secreto);
      expect(lineasLog.join("\n")).not.toContain(secreto);
    }
  });

  it("500 si falta DEMO_COORD_PASSWORD y no restablece", async () => {
    getServerEnv.mockReturnValue({ CRON_SECRET: SECRETO, DEMO_COORD_PASSWORD: undefined });
    expect((await GET(peticion(`Bearer ${SECRETO}`))).status).toBe(500);
    expect(restablecer).not.toHaveBeenCalled();
  });

  it("dos corridas seguidas son idempotentes desde la ruta", async () => {
    expect((await GET(peticion(`Bearer ${SECRETO}`))).status).toBe(200);
    expect((await GET(peticion(`Bearer ${SECRETO}`))).status).toBe(200);
  });
});

describe("configuración de runtime", () => {
  it("usa Node y declara una duración máxima", () => {
    expect(runtime).toBe("nodejs");
    expect(maxDuration).toBeGreaterThan(0);
  });
});
