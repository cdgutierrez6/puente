import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("@/core/privacy/reveal", () => ({ servicioRevelacion: { revelarContacto: vi.fn() } }));

import { POST } from "../route";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { crearSesionPanel } from "@/test/helpers/sesion-panel";
import { servicioRevelacion } from "@/core/privacy/reveal";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";

const authMock = auth as unknown as ReturnType<typeof vi.fn>;
const findUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const { sesionComo } = crearSesionPanel(authMock, findUnique);
const revelar = vi.mocked(servicioRevelacion.revelarContacto);
const casoId = "11111111-1111-1111-1111-111111111111";
const reclamoId = "22222222-2222-2222-2222-222222222222";

const sesion = (id: string) => ({ user: { id, rol: "VOLUNTARIO", organizacionId: null } });
function req(headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/panel/revelar", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ casoId, reclamoId }),
  });
}

let consola: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  authMock.mockReset();
  findUnique.mockReset();
  revelar.mockReset();
  revelar.mockResolvedValue({ ok: true, tipo: "MEDIADO", relaySessionId: "s1", urlHiloPanel: "/panel/relay/s1" });
  consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  _fijarLimitador(null);
  consola.mockRestore();
});

describe("POST /api/panel/revelar: rate-limit", () => {
  it("429 con Retry-After al superar 30 por usuario, sin llegar al servicio", async () => {
    sesionComo(sesion("u1"));
    for (let i = 0; i < 30; i++) expect((await POST(req())).status).toBe(200);
    revelar.mockClear();
    const res = await POST(req());
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(revelar).not.toHaveBeenCalled();
  });

  it("el cupo es por usuario: otro usuario no se ve afectado", async () => {
    sesionComo(sesion("u1"));
    for (let i = 0; i < 31; i++) await POST(req());
    sesionComo(sesion("u2"));
    expect((await POST(req())).status).toBe(200);
  });

  it("no consume cupo sin sesión", async () => {
    sesionComo(null);
    for (let i = 0; i < 40; i++) expect((await POST(req())).status).toBe(401);
  });

  it("falla CERRADO: 503 sin llegar al servicio si el limitador cae", async () => {
    sesionComo(sesion("u1"));
    _fijarLimitador({ consumir: () => Promise.reject(new Error("pg caído")) });
    const res = await POST(req());
    expect(res.status).toBe(503);
    expect(revelar).not.toHaveBeenCalled();
  });
});

describe("POST /api/panel/revelar: IP de auditoría", () => {
  it("usa la misma fuente que el rate-limit (x-vercel-forwarded-for) y no un hop falsificable", async () => {
    sesionComo(sesion("u1"));
    await POST(req({ "x-vercel-forwarded-for": "203.0.113.7", "x-forwarded-for": "1.1.1.1, 9.9.9.9" }));
    expect(revelar).toHaveBeenCalledWith(expect.objectContaining({ ip: "203.0.113.7" }));
  });

  it("audita null (no un texto) si no se pudo determinar la IP", async () => {
    sesionComo(sesion("u1"));
    await POST(req());
    expect(revelar).toHaveBeenCalledWith(expect.objectContaining({ ip: null }));
  });
});
