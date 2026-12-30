import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("@/lib/relay", () => ({ servicioRelay: { enviarMensajeOrg: vi.fn() } }));

import { POST } from "../route";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { crearSesionPanel } from "@/test/helpers/sesion-panel";
import { servicioRelay } from "@/lib/relay";
import { _resetLimites } from "@/lib/ratelimit";
import { MENSAJE_TEXTO_LIBRE_EN_DEMO } from "@/core/demo/guardias";
import { MENSAJE_SOLO_RESPUESTAS_DE_PRUEBA } from "@/core/demo/respuestas-ficticias";

/** Contrato HTTP del rechazo anti-PII del demo (la guarda en sí se prueba en core/relay/servicio.test.ts). */
const authMock = auth as unknown as ReturnType<typeof vi.fn>;
const findUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>;
const { sesionComo } = crearSesionPanel(authMock, findUnique);
const TELEFONO = "3001234567";

beforeEach(() => {
  _resetLimites();
  authMock.mockReset();
  findUnique.mockReset();
  sesionComo({ user: { id: "u1", rol: "VOLUNTARIO", organizacionId: "o1" } });
  vi.mocked(servicioRelay.enviarMensajeOrg).mockResolvedValue({ ok: false, motivo: "DATOS_PERSONALES_EN_DEMO" });
});

describe("POST /api/panel/relay/[sesionId] con texto libre en el caso de un visitante", () => {
  it("422 con la explicación en español (no un 409 mudo)", async () => {
    vi.mocked(servicioRelay.enviarMensajeOrg).mockResolvedValue({ ok: false, motivo: "SOLO_RESPUESTAS_DE_PRUEBA" });
    const res = await POST(
      new Request("http://localhost/api/panel/relay/s1", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cuerpo: "vamos para allá" }),
      }),
      { params: Promise.resolve({ sesionId: "s1" }) },
    );
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ ok: false, motivo: "SOLO_RESPUESTAS_DE_PRUEBA", error: MENSAJE_SOLO_RESPUESTAS_DE_PRUEBA });
  });
});

describe("POST /api/panel/relay/[sesionId] con datos personales en demo", () => {
  it("422 con mensaje claro en español y SIN devolver lo que escribió la org", async () => {
    const res = await POST(
      new Request("http://localhost/api/panel/relay/s1", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cuerpo: `llame al ${TELEFONO}` }),
      }),
      { params: Promise.resolve({ sesionId: "s1" }) },
    );
    expect(res.status).toBe(422);
    const j = await res.json();
    expect(j).toEqual({ ok: false, motivo: "DATOS_PERSONALES_EN_DEMO", error: MENSAJE_TEXTO_LIBRE_EN_DEMO });
    expect(JSON.stringify(j)).not.toContain(TELEFONO);
  });
});
