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

const authMock = auth as unknown as ReturnType<typeof vi.fn>;
const findUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const { sesionComo } = crearSesionPanel(authMock, findUnique);
const enviar = vi.mocked(servicioRelay.enviarMensajeOrg);
const sesion = (id: string) => ({ user: { id, rol: "VOLUNTARIO", organizacionId: "o1" } });
const req = () =>
  new Request("http://localhost/api/panel/relay/s1", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ cuerpo: "hola" }),
  });
const params = { params: Promise.resolve({ sesionId: "s1" }) };

let consola: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  authMock.mockReset();
  findUnique.mockReset();
  enviar.mockReset();
  enviar.mockResolvedValue({ ok: true, mensajeId: "m1" } as never);
  consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  _fijarLimitador(null);
  consola.mockRestore();
});

describe("POST /api/panel/relay/[sesionId]: rate-limit", () => {
  it("401 sin sesión (comportamiento conservado)", async () => {
    sesionComo(null);
    expect((await POST(req(), params)).status).toBe(401);
  });

  it("429 con Retry-After al superar 60 por usuario, sin llegar al servicio", async () => {
    sesionComo(sesion("u1"));
    for (let i = 0; i < 60; i++) expect((await POST(req(), params)).status).toBe(200);
    enviar.mockClear();
    const res = await POST(req(), params);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(enviar).not.toHaveBeenCalled();
  });

  it("falla CERRADO: 503 sin llegar al servicio si el limitador cae", async () => {
    sesionComo(sesion("u1"));
    _fijarLimitador({ consumir: () => Promise.reject(new Error("pg caído")) });
    expect((await POST(req(), params)).status).toBe(503);
    expect(enviar).not.toHaveBeenCalled();
  });
});
