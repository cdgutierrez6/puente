import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/relay", () => ({ servicioRelay: { enviarMensajeVictima: vi.fn() } }));
vi.mock("@/core/relay/seguimiento", () => ({ casoPorSeguimiento: vi.fn() }));

import { POST } from "../route";
import { generarToken } from "@/lib/token";
import { servicioRelay } from "@/lib/relay";
import { casoPorSeguimiento } from "@/core/relay/seguimiento";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";

const caso = vi.mocked(casoPorSeguimiento);
const enviar = vi.mocked(servicioRelay.enviarMensajeVictima);
const TOKEN = generarToken();
const TOKEN_A = generarToken();
const TOKEN_B = generarToken();
const SESION = "11111111-1111-1111-1111-111111111111";

function req(ip = "203.0.113.1") {
  return new Request("http://localhost/api/seguimiento/tok", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: JSON.stringify({ sesionId: SESION, cuerpo: "hola" }),
  });
}
const params = (token = TOKEN) => ({ params: Promise.resolve({ token }) });

let consola: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  caso.mockReset();
  enviar.mockReset();
  caso.mockResolvedValue({ id: "c1" } as never);
  enviar.mockResolvedValue({ ok: true, mensajeId: "m1" } as never);
  consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  _fijarLimitador(null);
  consola.mockRestore();
});

describe("POST /api/seguimiento/[token]: rate-limit", () => {
  it("429 con Retry-After al superar 30 mensajes por token, sin consultar la BD", async () => {
    for (let i = 0; i < 30; i++) expect((await POST(req(), params())).status).toBe(200);
    caso.mockClear();
    const res = await POST(req(), params());
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(caso).not.toHaveBeenCalled();
  });

  it("otra víctima en la misma IP (albergue) no queda bloqueada por el token ajeno", async () => {
    for (let i = 0; i < 31; i++) await POST(req(), params(TOKEN_A));
    expect((await POST(req(), params(TOKEN_B))).status).toBe(200);
  });

  it("falla CERRADO: 503 con Retry-After y sin consultar la BD si el limitador cae", async () => {
    _fijarLimitador({ consumir: () => Promise.reject(new Error("pg caído")) });
    const res = await POST(req(), params());
    expect(res.status).toBe(503);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(caso).not.toHaveBeenCalled();
  });
});

describe("POST /api/seguimiento/[token]: validar ANTES de limitar", () => {
  it("un token mal formado da 404 sin consumir ningún bucket ni tocar la BD", async () => {
    const espia = vi.fn();
    _fijarLimitador({ consumir: espia });
    for (const malo of ["tok", "a".repeat(44), "a".repeat(42), `${"a".repeat(42)}!`, "%00".repeat(20), "x".repeat(5_000)]) {
      const res = await POST(req(), params(malo));
      expect(res.status, malo.slice(0, 12)).toBe(404);
    }
    expect(espia).not.toHaveBeenCalled();
    expect(caso).not.toHaveBeenCalled();
  });

  it("un token bien formado sí consume IP y token (dos buckets)", async () => {
    const espia = vi.fn().mockResolvedValue({ permitido: true, restantes: 1, reinicioEn: Date.now() + 1000 });
    _fijarLimitador({ consumir: espia });
    await POST(req(), params());
    expect(espia).toHaveBeenCalledTimes(2);
  });
});
