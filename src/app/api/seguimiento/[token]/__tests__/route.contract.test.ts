import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/relay", () => ({ servicioRelay: { enviarMensajeVictima: vi.fn() } }));
vi.mock("@/core/relay/seguimiento", () => ({ casoPorSeguimiento: vi.fn() }));

import { POST } from "../route";
import { servicioRelay } from "@/lib/relay";
import { casoPorSeguimiento } from "@/core/relay/seguimiento";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";
import { CUERPO_MAX } from "@/core/relay/contract";
import { generarToken } from "@/lib/token";

/**
 * Matriz de contrato de POST /api/seguimiento/[token] (la credencial es el token, sin cuenta).
 * El cupo por token/IP ya está en limite.test.ts; aquí: 200/400/404/403/409/429/503 y que ningún
 * cuerpo ni log devuelva lo que la víctima escribió (teléfono, texto original).
 */

const caso = vi.mocked(casoPorSeguimiento);
const enviar = vi.mocked(servicioRelay.enviarMensajeVictima);
const SESION = "11111111-1111-1111-1111-111111111111";
const TELEFONO = "3001234567";
const TEXTO_VICTIMA = `Estoy en el techo, llámenme al ${TELEFONO}`;

function req(cuerpo: unknown = { sesionId: SESION, cuerpo: "hola" }, crudo?: string) {
  return new Request("http://localhost/api/seguimiento/tok", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": "203.0.113.1" },
    body: crudo ?? JSON.stringify(cuerpo),
  });
}
const params = { params: Promise.resolve({ token: generarToken() }) };

let salida: string[];
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  caso.mockReset();
  enviar.mockReset();
  caso.mockResolvedValue({ id: "c1" } as never);
  enviar.mockResolvedValue({ ok: true, mensajeId: "m1" } as never);
  salida = [];
  for (const nivel of ["log", "info", "warn", "error"] as const) {
    vi.spyOn(console, nivel).mockImplementation((...a: unknown[]) => void salida.push(a.map(String).join(" ")));
  }
});
afterEach(() => {
  _fijarLimitador(null);
  vi.restoreAllMocks();
});

describe("POST /api/seguimiento/[token]: matriz de estados", () => {
  it("200 { ok, mensajeId } y el servicio recibe el caso del TOKEN, no uno del cuerpo", async () => {
    const res = await POST(req({ sesionId: SESION, cuerpo: "hola", casoId: "otro-caso" }), params);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, mensajeId: "m1" });
    expect(enviar).toHaveBeenCalledWith({ casoId: "c1", sesionId: SESION, cuerpo: "hola" });
  });

  it("404 con token inválido o vencido, sin llegar al servicio", async () => {
    caso.mockResolvedValue(null);
    const res = await POST(req(), params);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: expect.any(String) });
    expect(enviar).not.toHaveBeenCalled();
  });

  it.each([
    ["JSON ilegible", undefined, "{no es json"],
    ["cuerpo ausente", { sesionId: SESION }, undefined],
    ["sesionId no es uuid", { sesionId: "s1", cuerpo: "hola" }, undefined],
    ["cuerpo vacío", { sesionId: SESION, cuerpo: "" }, undefined],
    [`cuerpo > ${CUERPO_MAX} caracteres`, { sesionId: SESION, cuerpo: "x".repeat(CUERPO_MAX + 1) }, undefined],
    ["cuerpo no es string", { sesionId: SESION, cuerpo: 123 }, undefined],
    ["JSON null", null, undefined],
  ])("400 %s, sin llegar al servicio", async (_n, cuerpo, crudo) => {
    const res = await POST(req(cuerpo, crudo), params);
    expect(res.status).toBe(400);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("acepta el cuerpo en el límite exacto", async () => {
    expect((await POST(req({ sesionId: SESION, cuerpo: "x".repeat(CUERPO_MAX) }), params)).status).toBe(200);
  });

  it.each([
    ["NO_AUTORIZADO", 403],
    ["SIN_SESION", 404],
    ["SESION_EXPIRADA", 409],
    ["RECLAMO_INACTIVO", 409],
    ["CONSENTIMIENTO_RETIRADO", 409],
    ["PII_PURGADA", 409],
  ])("el rechazo %s del servicio es HTTP %i", async (motivo, status) => {
    enviar.mockResolvedValue({ ok: false, motivo } as never);
    const res = await POST(req(), params);
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ ok: false, motivo });
  });

  it("429 con Retry-After cuando se agota el cupo, sin consultar la BD", async () => {
    _fijarLimitador({ consumir: async () => ({ permitido: false, restantes: 0, reinicioEn: Date.now() + 8000 }) });
    const res = await POST(req(), params);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(caso).not.toHaveBeenCalled();
  });

  it("503 si el limitador cae (falla cerrado) sin filtrar el motivo interno", async () => {
    _fijarLimitador({ consumir: () => Promise.reject(new Error(`pg: relación rate_limit ${TELEFONO}`)) });
    const res = await POST(req(), params);
    expect(res.status).toBe(503);
    const cuerpo = JSON.stringify(await res.json());
    expect(cuerpo).not.toMatch(/pg:|rate_limit|3001234567/);
  });
});

describe("POST /api/seguimiento/[token]: la víctima no se filtra", () => {
  const todosLosCasos = async () => {
    const respuestas: Response[] = [];
    // 200
    respuestas.push(await POST(req({ sesionId: SESION, cuerpo: TEXTO_VICTIMA }), params));
    // 400
    respuestas.push(await POST(req({ sesionId: "x", cuerpo: TEXTO_VICTIMA }), params));
    // 403, 404, 409 del servicio
    for (const motivo of ["NO_AUTORIZADO", "SIN_SESION", "SESION_EXPIRADA"]) {
      enviar.mockResolvedValueOnce({ ok: false, motivo } as never);
      respuestas.push(await POST(req({ sesionId: SESION, cuerpo: TEXTO_VICTIMA }), params));
    }
    // 404 token
    caso.mockResolvedValueOnce(null);
    respuestas.push(await POST(req({ sesionId: SESION, cuerpo: TEXTO_VICTIMA }), params));
    // 503 limitador
    _fijarLimitador({ consumir: () => Promise.reject(new Error(TEXTO_VICTIMA)) });
    respuestas.push(await POST(req({ sesionId: SESION, cuerpo: TEXTO_VICTIMA }), params));
    _fijarLimitador(null);
    return respuestas;
  };

  it("ninguna respuesta (200/400/403/404/409/503) devuelve el teléfono ni el texto de la víctima", async () => {
    const respuestas = await todosLosCasos();
    expect(respuestas.map((r) => r.status)).toEqual([200, 400, 403, 404, 409, 404, 503]);
    for (const r of respuestas) {
      const serializado = JSON.stringify(await r.json()) + JSON.stringify([...r.headers]);
      expect(serializado).not.toContain(TELEFONO);
      expect(serializado).not.toContain("Estoy en el techo");
    }
  });

  it("higiene de logs: una corrida completa no deja el teléfono ni el texto en ninguna línea", async () => {
    await todosLosCasos();
    expect(salida.length).toBeGreaterThan(0); // el 503 sí registra ratelimit.fallo: el test no es vacuo
    const volcado = salida.join("\n");
    expect(volcado).not.toContain(TELEFONO);
    expect(volcado).not.toContain("Estoy en el techo");
  });
});
