import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/core/zones/mapa", () => ({ agregadoMapa: vi.fn() }));

import { GET } from "../route";
import { agregadoMapa } from "@/core/zones/mapa";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";

/**
 * Contrato público de GET /api/mapa. El rate-limit (429, fail-open) ya lo cubre limite.test.ts;
 * aquí: forma de la respuesta, caché y que NADA de PII sale en el cuerpo ni en los logs.
 */

const agregado = vi.mocked(agregadoMapa);
const TELEFONO = "3001234567";
const req = () => new Request("http://localhost/api/mapa", { headers: { "x-real-ip": "203.0.113.9" } });

let salida: string[];
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  agregado.mockReset();
  salida = [];
  for (const nivel of ["log", "info", "warn", "error"] as const) {
    vi.spyOn(console, nivel).mockImplementation((...a: unknown[]) => void salida.push(a.map(String).join(" ")));
  }
});
afterEach(() => {
  _fijarLimitador(null);
  vi.restoreAllMocks();
});

describe("GET /api/mapa: contrato", () => {
  it("200 con { data } y caché pública corta", async () => {
    agregado.mockResolvedValue([{ zona: "z1", total: 7 }] as never);
    const res = await GET(req());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: [{ zona: "z1", total: 7 }] });
    const cc = res.headers.get("cache-control") ?? "";
    expect(cc).toContain("public");
    expect(cc).toMatch(/max-age=\d+/);
  });

  it("los errores no se cachean: el 429 no lleva Cache-Control público", async () => {
    agregado.mockResolvedValue([]);
    _fijarLimitador({ consumir: async () => ({ permitido: false, restantes: 0, reinicioEn: Date.now() + 5000 }) });
    const res = await GET(req());
    expect(res.status).toBe(429);
    expect(res.headers.get("cache-control") ?? "").not.toContain("public");
    expect(await res.json()).toEqual({ error: expect.any(String) });
  });

  it("si el agregado falla responde 200 vacío y NO filtra el mensaje crudo ni en el cuerpo ni en el log", async () => {
    agregado.mockRejectedValue(new Error(`fila con telefono ${TELEFONO} en zona z1`));
    const res = await GET(req());
    expect(res.status).toBe(200);
    const cuerpo = JSON.stringify(await res.json());
    expect(cuerpo).not.toContain(TELEFONO);
    expect(cuerpo).not.toContain("telefono");
    expect(salida.join("\n")).not.toContain(TELEFONO);
    expect(salida.some((l) => l.includes("mapa.error"))).toBe(true);
  });

  it("los métodos que mutan no existen en la ruta (solo GET)", async () => {
    const modulo = await import("../route");
    expect(Object.keys(modulo).sort()).toEqual(["GET"]);
  });
});
