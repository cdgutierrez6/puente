import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("@/lib/relay", () => ({ servicioRelay: { enviarMensajeOrg: vi.fn() } }));

import { POST } from "../route";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { servicioRelay } from "@/lib/relay";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";
import { crearSesionPanel } from "@/test/helpers/sesion-panel";

/** Regresión: la ORG solo escribe a la víctima si la BD la reconoce hoy como operador activo. */
const authMock = auth as unknown as ReturnType<typeof vi.fn>;
const findUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const { sesionComo, estadoEnBd } = crearSesionPanel(authMock, findUnique);
const enviar = vi.mocked(servicioRelay.enviarMensajeOrg);

const JWT = { user: { id: "u1", rol: "VOLUNTARIO", organizacionId: "o1" } };
const req = () =>
  new Request("http://localhost/api/panel/relay/s1", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ cuerpo: "hola" }),
  });
const params = { params: Promise.resolve({ sesionId: "s1" }) };

beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  authMock.mockReset();
  findUnique.mockReset();
  enviar.mockReset();
  enviar.mockResolvedValue({ ok: true, mensajeId: "m1" } as never);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  sesionComo(JWT);
});
afterEach(() => vi.restoreAllMocks());

describe("POST /api/panel/relay/[sesionId]: la BD manda sobre el JWT", () => {
  it("referencia: usuario activo -> 200", async () => {
    expect((await POST(req(), params)).status).toBe(200);
  });

  it.each([
    ["suspendido", { id: "u1", rol: "VOLUNTARIO", organizacionId: "o1", suspendidoEn: new Date() }],
    ["degradado a PUBLICO", { id: "u1", rol: "PUBLICO", organizacionId: null, suspendidoEn: null }],
    ["borrado", null],
  ] as const)("401 si el usuario está %s, sin llegar al servicio", async (_n, fila) => {
    estadoEnBd(fila as never);
    expect((await POST(req(), params)).status).toBe(401);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("401 si la BD falla (fail-closed)", async () => {
    findUnique.mockRejectedValue(new Error("ECONNREFUSED"));
    expect((await POST(req(), params)).status).toBe(401);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("el servicio recibe el actor de la BD (rol y organización actuales)", async () => {
    estadoEnBd({ id: "u1", rol: "COORDINADOR", organizacionId: "o-nueva", suspendidoEn: null });
    await POST(req(), params);
    expect(enviar).toHaveBeenCalledWith(expect.objectContaining({ usuario: { id: "u1", rol: "COORDINADOR", organizacionId: "o-nueva" } }));
  });
});
