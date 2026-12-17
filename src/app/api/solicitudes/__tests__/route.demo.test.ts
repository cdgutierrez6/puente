import { describe, it, expect, beforeEach, vi } from "vitest";

// R3.0 (decisión de Cristian): en demo la ruta rechaza TODO con 403 antes de limitar, leer el cuerpo o
// tocar la base. Antes este archivo afirmaba 422 por datos personales (la demo aún creaba casos de
// ejemplo); esa guardia de texto sigue viva en el servicio como segunda capa, pero la ruta ya no llega.
vi.stubEnv("PUENTE_MODO", "demo");

vi.mock("@/core/intake/servicio", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/core/intake/servicio")>();
  return { ...actual, registrarSolicitud: vi.fn() };
});

import { POST } from "../route";
import { registrarSolicitud } from "@/core/intake/servicio";
import { _resetLimites } from "@/lib/ratelimit";

function req(body: unknown) {
  return new Request("http://localhost/api/solicitudes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const base = { texto: "necesitamos agua", codMpio: "66001", viaIntake: "TERCERO" };

beforeEach(() => {
  _resetLimites();
  vi.mocked(registrarSolicitud).mockReset();
});

describe("POST /api/solicitudes en modo demo", () => {
  it.each([
    ["solicitud válida y limpia", base],
    ["con teléfono", { ...base, contacto: { telefono: "3001234567" } }],
    ["JSON roto", "{no-json"],
    ["cuerpo vacío", {}],
  ])("403 SOLICITUD_NO_DISPONIBLE_EN_DEMO con %s, sin tocar el servicio", async (_n, cuerpo) => {
    const res = await POST(req(cuerpo));
    expect(res.status).toBe(403);
    const j = await res.json();
    expect(j.codigo).toBe("SOLICITUD_NO_DISPONIBLE_EN_DEMO");
    expect(j.error).toMatch(/demo: no se guarda nada/);
    expect(j.error).toMatch(/número local de emergencias/);
    expect(j.error).not.toMatch(/\b123\b/);
    expect(registrarSolicitud).not.toHaveBeenCalled();
    expect(JSON.stringify(j)).not.toMatch(/3001234567/);
  });

  it("no promete ayuda ni confirma recibo", async () => {
    const j = await (await POST(req(base))).json();
    expect(j.error).not.toMatch(/recibimos|en camino|registrad[ao]/i);
    expect(j.data).toBeUndefined();
  });
});
