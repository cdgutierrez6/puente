import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/core/organizaciones/registro", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/core/organizaciones/registro")>();
  return { ...actual, registrarOrganizacion: vi.fn() };
});
// Explícito (no depende del default de PUENTE_MODO ni del .env): este archivo prueba EL MODO DEMO.
vi.mock("@/lib/modo", () => ({ esModoDemo: () => true }));

import { POST } from "../route";
import { registrarOrganizacion } from "@/core/organizaciones/registro";
import { _resetLimites } from "@/lib/ratelimit";
import { MENSAJE_REGISTRO_ORG_EN_DEMO } from "@/core/demo/guardias";

const CORREO = "persona.real@correo.com";

beforeEach(() => {
  _resetLimites();
  vi.mocked(registrarOrganizacion).mockReset();
});

describe("POST /api/organizaciones en modo demo", () => {
  it("403 con mensaje claro, sin leer el cuerpo ni registrar nada, y sin eco del correo", async () => {
    const res = await POST(
      new Request("http://localhost/api/organizaciones", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ nombre: "Org Real", email: CORREO, password: "clave-real-123" }),
      }),
    );
    expect(res.status).toBe(403);
    const j = await res.json();
    expect(j).toEqual({ error: MENSAJE_REGISTRO_ORG_EN_DEMO, codigo: "REGISTRO_NO_DISPONIBLE_EN_DEMO" });
    expect(JSON.stringify(j)).not.toContain(CORREO);
    expect(registrarOrganizacion).not.toHaveBeenCalled();
  });
});
