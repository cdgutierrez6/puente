import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

// R3.0: en demo la ruta corta con 403 antes del limitador; esta política se prueba fuera de demo.
vi.mock("@/lib/modo", () => ({ esModoDemo: () => false }));

vi.mock("@/core/intake/servicio", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/core/intake/servicio")>();
  return { ...actual, registrarSolicitud: vi.fn() };
});

import { POST } from "../route";
import { registrarSolicitud } from "@/core/intake/servicio";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";

const registrar = vi.mocked(registrarSolicitud);
const cuerpo = JSON.stringify({ texto: "necesitamos agua", codMpio: "66001", viaIntake: "TERCERO" });
const req = (ip = "203.0.113.1") =>
  new Request("http://localhost/api/solicitudes", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: cuerpo,
  });

let consola: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  registrar.mockReset();
  consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  _fijarLimitador(null);
  consola.mockRestore();
});

describe("POST /api/solicitudes: política del limitador", () => {
  it("429 con Retry-After al superar el cupo, sin registrar nada", async () => {
    registrar.mockResolvedValue({ casoId: "c", prioridadNivel: "MEDIO", categorias: [], fuenteTriage: "REGLAS", idempotente: false } as never);
    for (let i = 0; i < 20; i++) expect((await POST(req())).status).toBe(201);
    registrar.mockClear();
    const res = await POST(req());
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(registrar).not.toHaveBeenCalled();
  });

  it("falla CERRADO: 503 con Retry-After y sin registrar si el limitador cae", async () => {
    _fijarLimitador({ consumir: () => Promise.reject(new Error("pg caído")) });
    const res = await POST(req());
    expect(res.status).toBe(503);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(registrar).not.toHaveBeenCalled();
  });

  it("un XFF multi-hop no deja elegir la clave: rotar el hop del cliente no evade el límite", async () => {
    registrar.mockResolvedValue({ casoId: "c", prioridadNivel: "MEDIO", categorias: [], fuenteTriage: "REGLAS", idempotente: false } as never);
    const conXff = (falsa: string) =>
      new Request("http://localhost/api/solicitudes", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": `${falsa}, 203.0.113.9` },
        body: cuerpo,
      });
    for (let i = 0; i < 20; i++) await POST(conXff(`10.0.0.${i + 1}`));
    expect((await POST(conXff("10.9.9.9"))).status).toBe(429);
  });
});
