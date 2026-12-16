import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/core/zones/mapa", () => ({ agregadoMapa: vi.fn() }));

import { GET } from "../route";
import { agregadoMapa } from "@/core/zones/mapa";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";

const agregado = vi.mocked(agregadoMapa);
const req = (ip = "203.0.113.1") => new Request("http://localhost/api/mapa", { headers: { "x-real-ip": ip } });

let consola: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  agregado.mockReset();
  agregado.mockResolvedValue([]);
  consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  _fijarLimitador(null);
  consola.mockRestore();
});

describe("GET /api/mapa: rate-limit", () => {
  it("429 con Retry-After tras 60 peticiones y sin consultar el agregado", async () => {
    for (let i = 0; i < 60; i++) expect((await GET(req())).status).toBe(200);
    agregado.mockClear();
    const res = await GET(req());
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(agregado).not.toHaveBeenCalled();
  });

  it("falla ABIERTO si el limitador cae: sirve el mapa y deja un error en el log", async () => {
    _fijarLimitador({ consumir: () => Promise.reject(new Error("pg caído")) });
    const res = await GET(req());
    expect(res.status).toBe(200);
    expect(agregado).toHaveBeenCalledTimes(1);
    expect(consola.mock.calls.some((c) => String(c[0]).includes("ratelimit.fallo"))).toBe(true);
  });

  it("conserva el comportamiento ante error del agregado: 200 vacío, sin stack", async () => {
    agregado.mockRejectedValue(new Error("boom con telefono 3001234567"));
    const res = await GET(req());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: [] });
    expect(consola.mock.calls.some((c) => String(c[0]).includes("3001234567"))).toBe(false);
  });
});
