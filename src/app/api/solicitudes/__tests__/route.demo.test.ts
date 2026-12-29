import { describe, it, expect, beforeEach, vi } from "vitest";

// Sin datos reales (PUENTE_MODO=demo) la ruta solo recibe solicitudes ficticias si el reinicio diario
// que las borra puede correr (ADR-0010). Sin esa configuración, rechaza TODO con 403 antes de limitar,
// leer el cuerpo o tocar la base.
vi.stubEnv("PUENTE_MODO", "demo");

const config = vi.hoisted(() => ({ recibe: false }));
vi.mock("@/lib/modo", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/modo")>()),
  recibeSolicitudesDeEjemplo: () => config.recibe,
}));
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
  config.recibe = false;
  _resetLimites();
  vi.mocked(registrarSolicitud).mockReset();
});

describe("POST /api/solicitudes sin datos reales y sin reinicio diario configurado", () => {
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
    expect(j.error).toMatch(/no se guarda nada/);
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

describe("POST /api/solicitudes sin datos reales, recibiendo solicitudes ficticias", () => {
  beforeEach(() => {
    config.recibe = true;
    vi.mocked(registrarSolicitud).mockResolvedValue({
      casoId: "c1",
      prioridadNivel: "MEDIO",
      categorias: ["AGUA_POTABLE"],
      fuenteTriage: "REGLAS",
      idempotente: false,
    });
  });

  it("llega al servicio (que aplica las guardas) y responde 201", async () => {
    expect((await POST(req(base))).status).toBe(201);
    expect(registrarSolicitud).toHaveBeenCalledTimes(1);
  });

  it("mantiene el límite por IP: la petición 21 de la ventana recibe 429 y no llega al servicio", async () => {
    for (let i = 0; i < 20; i++) expect((await POST(req(base))).status).toBe(201);
    expect((await POST(req(base))).status).toBe(429);
    expect(registrarSolicitud).toHaveBeenCalledTimes(20);
  });
});
