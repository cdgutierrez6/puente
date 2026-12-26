import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/lib/relay", () => ({ servicioRelay: { enviarMensajeVictima: vi.fn() } }));
vi.mock("@/core/relay/seguimiento", () => ({ casoPorSeguimiento: vi.fn() }));

import { POST } from "../route";
import { servicioRelay } from "@/lib/relay";
import { casoPorSeguimiento } from "@/core/relay/seguimiento";
import { _resetLimites } from "@/lib/ratelimit";
import { MENSAJE_TEXTO_LIBRE_EN_DEMO } from "@/core/demo/guardias";
import { generarToken } from "@/lib/token";
import { esTokenSeguimientoValido } from "@/lib/ratelimit-claves";
import { TOKEN_EJEMPLO_SOLO_LECTURA, TOKEN_SEGUIMIENTO_DEMO, resolverEnlaceSeguimiento } from "@/core/demo/caso-ejemplo";

/** Contrato HTTP del rechazo anti-PII del demo (la guarda en sí se prueba en core/relay/servicio.test.ts). */
const SESION = "11111111-1111-1111-1111-111111111111";
const TELEFONO = "3001234567";

beforeEach(() => {
  _resetLimites();
  vi.mocked(casoPorSeguimiento).mockResolvedValue({ id: "c1" } as never);
  vi.mocked(servicioRelay.enviarMensajeVictima).mockResolvedValue({ ok: false, motivo: "DATOS_PERSONALES_EN_DEMO" });
});

describe("POST /api/seguimiento/[token] con datos personales en demo", () => {
  it("422 con mensaje claro en español y SIN devolver lo que escribió la víctima", async () => {
    const res = await POST(
      new Request("http://localhost/api/seguimiento/tok", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sesionId: SESION, cuerpo: `llámenme al ${TELEFONO}` }),
      }),
      { params: Promise.resolve({ token: generarToken() }) },
    );
    expect(res.status).toBe(422);
    const j = await res.json();
    expect(j).toEqual({ ok: false, motivo: "DATOS_PERSONALES_EN_DEMO", error: MENSAJE_TEXTO_LIBRE_EN_DEMO });
    expect(JSON.stringify(j)).not.toContain(TELEFONO);
  });
});

describe("POST /api/seguimiento/[token] con el alias de solo lectura del ejemplo", () => {
  it("es de solo lectura: 403 sin tocar la base, por muchas veces que se intente (no hay cupo que agotar)", async () => {
    vi.mocked(casoPorSeguimiento).mockClear();
    vi.mocked(servicioRelay.enviarMensajeVictima).mockClear();
    for (let i = 0; i < 40; i++) {
      const res = await POST(new Request("http://localhost/api/seguimiento/x", { method: "POST" }), {
        params: Promise.resolve({ token: TOKEN_EJEMPLO_SOLO_LECTURA }),
      });
      expect(res.status).toBe(403);
    }
    expect(casoPorSeguimiento).not.toHaveBeenCalled();
    expect(servicioRelay.enviarMensajeVictima).not.toHaveBeenCalled();
  });
});

describe("enlaces del caso de ejemplo", () => {
  it("el alias resuelve al mismo caso, en solo lectura; el original conserva la escritura", () => {
    expect(resolverEnlaceSeguimiento(TOKEN_EJEMPLO_SOLO_LECTURA)).toEqual({ tokenDelCaso: TOKEN_SEGUIMIENTO_DEMO, soloLectura: true });
    expect(resolverEnlaceSeguimiento(TOKEN_SEGUIMIENTO_DEMO)).toEqual({ tokenDelCaso: TOKEN_SEGUIMIENTO_DEMO, soloLectura: false });
  });

  it("los dos tienen formato de token real (si no, la API respondería 404)", () => {
    expect(esTokenSeguimientoValido(TOKEN_EJEMPLO_SOLO_LECTURA)).toBe(true);
    expect(esTokenSeguimientoValido(TOKEN_SEGUIMIENTO_DEMO)).toBe(true);
  });

  it("POST con el token del recorrido sí llega al servicio de relay", async () => {
    vi.mocked(servicioRelay.enviarMensajeVictima).mockResolvedValue({ ok: true, mensajeId: "m1" });
    const res = await POST(
      new Request("http://localhost/api/seguimiento/x", { method: "POST", body: JSON.stringify({ sesionId: SESION, cuerpo: "Seguimos aquí" }) }),
      { params: Promise.resolve({ token: TOKEN_SEGUIMIENTO_DEMO }) },
    );
    expect(res.status).toBe(200);
    expect(casoPorSeguimiento).toHaveBeenLastCalledWith(TOKEN_SEGUIMIENTO_DEMO);
  });
});
