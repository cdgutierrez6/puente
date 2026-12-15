import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("@/lib/relay", () => ({ servicioRelay: { enviarMensajeOrg: vi.fn() } }));

import { POST } from "../route";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { crearSesionPanel } from "@/test/helpers/sesion-panel";
import { servicioRelay } from "@/lib/relay";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";
import { CUERPO_MAX } from "@/core/relay/contract";

/**
 * Matriz de contrato de POST /api/panel/relay/[sesionId] (la ORG escribe a la víctima).
 * El cupo por usuario está en limite.test.ts. Aquí: 200/400/401/403/404/409/429/503 y que la
 * respuesta nunca incluya teléfono ni textoOriginal de la víctima.
 */

const authMock = auth as unknown as ReturnType<typeof vi.fn>;
const findUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const { sesionComo } = crearSesionPanel(authMock, findUnique);
const enviar = vi.mocked(servicioRelay.enviarMensajeOrg);
const TELEFONO = "3001234567";
const VOLUNTARIO = { user: { id: "u1", rol: "VOLUNTARIO", organizacionId: "o1" } };

function req(cuerpo: unknown = { cuerpo: "hola" }, crudo?: string) {
  return new Request("http://localhost/api/panel/relay/s1", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: crudo ?? JSON.stringify(cuerpo),
  });
}
const params = { params: Promise.resolve({ sesionId: "s1" }) };

let salida: string[];
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  authMock.mockReset();
  findUnique.mockReset();
  enviar.mockReset();
  sesionComo(VOLUNTARIO);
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

describe("POST /api/panel/relay/[sesionId]: autenticación", () => {
  it.each([
    ["sin sesión", null],
    ["sesión sin id", { user: { rol: "VOLUNTARIO" } }],
    ["rol PUBLICO", { user: { id: "u1", rol: "PUBLICO", organizacionId: null } }],
  ])("401 %s, sin tocar limitador ni servicio", async (_n, sesion) => {
    sesionComo(sesion);
    const res = await POST(req(), params);
    expect(res.status).toBe(401);
    expect(enviar).not.toHaveBeenCalled();
  });

  it.each(["VOLUNTARIO", "COORDINADOR", "ADMIN"])("rol %s puede enviar", async (rol) => {
    sesionComo({ user: { id: "u1", rol, organizacionId: "o1" } });
    expect((await POST(req(), params)).status).toBe(200);
  });
});

describe("POST /api/panel/relay/[sesionId]: matriz de estados", () => {
  it("200 { ok, mensajeId } y el servicio recibe actor de la SESIÓN y sesionId de la URL", async () => {
    const res = await POST(req({ cuerpo: "hola", usuario: { id: "otro", rol: "ADMIN" } }), params);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, mensajeId: "m1" });
    // Un body que intenta suplantar al actor no puede cambiar quién envía.
    expect(enviar).toHaveBeenCalledWith({
      sesionId: "s1",
      usuario: { id: "u1", rol: "VOLUNTARIO", organizacionId: "o1" },
      cuerpo: "hola",
    });
  });

  it.each([
    ["JSON ilegible", undefined, "{no es json"],
    ["cuerpo ausente", {}, undefined],
    ["cuerpo vacío", { cuerpo: "" }, undefined],
    [`cuerpo > ${CUERPO_MAX} caracteres`, { cuerpo: "x".repeat(CUERPO_MAX + 1) }, undefined],
    ["cuerpo no es string", { cuerpo: ["a"] }, undefined],
  ])("400 %s, sin llegar al servicio", async (_n, cuerpo, crudo) => {
    const res = await POST(req(cuerpo, crudo), params);
    expect(res.status).toBe(400);
    expect(enviar).not.toHaveBeenCalled();
  });

  it.each([
    ["NO_AUTORIZADO", 403],
    ["SIN_SESION", 404],
    ["SESION_EXPIRADA", 409],
    ["RECLAMO_INACTIVO", 409],
    ["ORG_NO_APROBADA", 409],
    ["CONSENTIMIENTO_RETIRADO", 409],
    ["PII_PURGADA", 409],
    ["CASO_NO_VERIFICADO", 409],
    ["MENSAJE_BLOQUEADO", 409],
  ])("el rechazo %s del servicio es HTTP %i", async (motivo, status) => {
    enviar.mockResolvedValue({ ok: false, motivo } as never);
    const res = await POST(req(), params);
    expect(res.status).toBe(status);
    expect(await res.json()).toMatchObject({ ok: false, motivo });
  });

  it("429 con Retry-After cuando el usuario agota su cupo", async () => {
    _fijarLimitador({ consumir: async () => ({ permitido: false, restantes: 0, reinicioEn: Date.now() + 4000 }) });
    const res = await POST(req(), params);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("503 si el limitador cae, sin filtrar el error interno", async () => {
    _fijarLimitador({ consumir: () => Promise.reject(new Error("ECONNREFUSED 10.0.0.5:5432")) });
    const res = await POST(req(), params);
    expect(res.status).toBe(503);
    expect(JSON.stringify(await res.json())).not.toMatch(/ECONNREFUSED|10\.0\.0\.5/);
  });
});

describe("POST /api/panel/relay/[sesionId]: la víctima no se filtra", () => {
  it("ninguna respuesta ni log contiene teléfono ni textoOriginal, aunque el servicio los tuviera a mano", async () => {
    const casos: Array<() => Promise<Response>> = [
      async () => POST(req(), params),
      async () => POST(req({ cuerpo: "" }), params),
      async () => {
        authMock.mockResolvedValueOnce(null);
        return POST(req(), params);
      },
      async () => {
        enviar.mockResolvedValueOnce({ ok: false, motivo: "NO_AUTORIZADO", telefono: TELEFONO, textoOriginal: "Estoy en el techo" } as never);
        return POST(req(), params);
      },
      async () => {
        _fijarLimitador({ consumir: () => Promise.reject(new Error(`Estoy en el techo ${TELEFONO}`)) });
        return POST(req(), params);
      },
    ];
    for (const caso of casos) {
      const r = await caso();
      _fijarLimitador(null);
      const serializado = JSON.stringify(await r.json());
      expect(serializado, `status ${r.status}`).not.toContain(TELEFONO);
      expect(serializado).not.toContain("techo");
    }
    expect(salida.join("\n")).not.toContain(TELEFONO);
    expect(salida.join("\n")).not.toContain("techo");
  });
});
