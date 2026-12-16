import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("@/core/privacy/reveal", () => ({ servicioRevelacion: { revelarContacto: vi.fn() } }));

import { POST } from "../route";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { crearSesionPanel } from "@/test/helpers/sesion-panel";
import { servicioRevelacion } from "@/core/privacy/reveal";

// `auth` está sobrecargada (wrapper de middleware + getter de sesión); la tratamos como mock plano.
const authMock = auth as unknown as ReturnType<typeof vi.fn>;
const findUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const { sesionComo } = crearSesionPanel(authMock, findUnique);
const revealMock = vi.mocked(servicioRevelacion.revelarContacto);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sesion = (rol: string): any => ({ user: { id: "u1", rol, organizacionId: null } });
const casoId = "11111111-1111-1111-1111-111111111111";
const reclamoId = "22222222-2222-2222-2222-222222222222";

function req(body: unknown) {
  return new Request("http://localhost/api/panel/revelar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  authMock.mockReset();
  findUnique.mockReset();
  revealMock.mockReset();
});

describe("POST /api/panel/revelar", () => {
  it("401 sin sesión", async () => {
    sesionComo(null);
    expect((await POST(req({ casoId, reclamoId }))).status).toBe(401);
  });

  it("401 con rol PUBLICO", async () => {
    sesionComo(sesion("PUBLICO"));
    expect((await POST(req({ casoId, reclamoId }))).status).toBe(401);
  });

  it("400 con payload inválido", async () => {
    sesionComo(sesion("VOLUNTARIO"));
    expect((await POST(req({ casoId: "no-uuid", reclamoId }))).status).toBe(400);
  });

  it("200 cuando revela ok", async () => {
    sesionComo(sesion("VOLUNTARIO"));
    revealMock.mockResolvedValue({ ok: true, tipo: "MEDIADO", relaySessionId: "s1", urlHiloPanel: "/panel/relay/s1" });
    expect((await POST(req({ casoId, reclamoId }))).status).toBe(200);
  });

  it("429 en LIMITE_COSECHA", async () => {
    sesionComo(sesion("COORDINADOR"));
    revealMock.mockResolvedValue({ ok: false, motivo: "LIMITE_COSECHA" });
    expect((await POST(req({ casoId, reclamoId }))).status).toBe(429);
  });

  it("410 en PII_PURGADA", async () => {
    sesionComo(sesion("VOLUNTARIO"));
    revealMock.mockResolvedValue({ ok: false, motivo: "PII_PURGADA" });
    expect((await POST(req({ casoId, reclamoId }))).status).toBe(410);
  });

  it("403 en SIN_RECLAMO_ACTIVO", async () => {
    sesionComo(sesion("VOLUNTARIO"));
    revealMock.mockResolvedValue({ ok: false, motivo: "SIN_RECLAMO_ACTIVO" });
    expect((await POST(req({ casoId, reclamoId }))).status).toBe(403);
  });
});
