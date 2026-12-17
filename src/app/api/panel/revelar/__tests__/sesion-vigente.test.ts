import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("@/core/privacy/reveal", () => ({ servicioRevelacion: { revelarContacto: vi.fn() } }));

import { POST } from "../route";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { servicioRevelacion } from "@/core/privacy/reveal";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";
import { crearSesionPanel } from "@/test/helpers/sesion-panel";

/**
 * Regresión: la ruta autoriza con el estado de la BD, no con el rol que lleva el JWT.
 * El JWT dice VOLUNTARIO en todos los casos; lo que cambia es lo que la BD sabe HOY.
 */
const authMock = auth as unknown as ReturnType<typeof vi.fn>;
const findUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const { sesionComo, estadoEnBd } = crearSesionPanel(authMock, findUnique);
const revelar = vi.mocked(servicioRevelacion.revelarContacto);

const JWT = { user: { id: "u1", rol: "VOLUNTARIO", organizacionId: "o1" } };
const req = () =>
  new Request("http://localhost/api/panel/revelar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ casoId: "11111111-1111-1111-1111-111111111111", reclamoId: "22222222-2222-2222-2222-222222222222" }),
  });

beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  authMock.mockReset();
  findUnique.mockReset();
  revelar.mockReset();
  revelar.mockResolvedValue({ ok: true, tipo: "MEDIADO", relaySessionId: "s1", urlHiloPanel: "/panel/relay/s1" });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  sesionComo(JWT);
});
afterEach(() => vi.restoreAllMocks());

describe("POST /api/panel/revelar: la BD manda sobre el JWT", () => {
  it("referencia: usuario activo con el rol del token -> 200", async () => {
    expect((await POST(req())).status).toBe(200);
  });

  it.each([
    ["suspendido tras emitirse el token", { id: "u1", rol: "COORDINADOR", organizacionId: "o1", suspendidoEn: new Date() }],
    ["degradado a PUBLICO tras emitirse el token", { id: "u1", rol: "PUBLICO", organizacionId: null, suspendidoEn: null }],
    ["usuario borrado", null],
  ] as const)("401 si el usuario está %s, sin llegar al servicio", async (_n, fila) => {
    estadoEnBd(fila as never);
    const res = await POST(req());
    expect(res.status).toBe(401);
    expect(revelar).not.toHaveBeenCalled();
  });

  it("401 si la BD falla (no se puede comprobar la suspensión: fail-closed)", async () => {
    findUnique.mockRejectedValue(new Error("ECONNREFUSED"));
    expect((await POST(req())).status).toBe(401);
    expect(revelar).not.toHaveBeenCalled();
  });

  it("el servicio recibe rol/organización de la BD, no los del token", async () => {
    estadoEnBd({ id: "u1", rol: "COORDINADOR", organizacionId: "o-nueva", suspendidoEn: null });
    await POST(req());
    expect(revelar).toHaveBeenCalledWith(expect.objectContaining({ usuarioId: "u1", organizacionId: "o-nueva" }));
  });
});
