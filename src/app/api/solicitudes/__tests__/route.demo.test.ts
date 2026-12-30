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
import { _fijarLimitador, _resetLimites, LimitadorMemoria } from "@/lib/ratelimit";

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

describe("POST /api/solicitudes: tope diario de una sola IP", () => {
  it("la prueba 31 del día desde la misma IP recibe 429 aunque la ventana corta ya haya pasado", async () => {
    config.recibe = true;
    vi.mocked(registrarSolicitud).mockResolvedValue({
      casoId: "c1",
      prioridadNivel: "MEDIO",
      categorias: [],
      fuenteTriage: "REGLAS",
      idempotente: false,
    });
    // El limitador en memoria fija su reloj al construirse: se le inyecta uno que se puede adelantar.
    let reloj = 0;
    _fijarLimitador(new LimitadorMemoria(() => reloj));
    try {
      for (let i = 0; i < 30; i++) {
        if (i === 20) reloj += 6 * 60_000;
        expect((await POST(req(base))).status).toBe(201);
      }
      reloj += 6 * 60_000;
      const res = await POST(req(base));
      expect(res.status).toBe(429);
      expect((await res.json()).error).toMatch(/Alcanzaste el máximo/);
      expect(registrarSolicitud).toHaveBeenCalledTimes(30);
    } finally {
      _fijarLimitador(null);
    }
  });
});

describe("POST /api/solicitudes: tope de todos los visitantes juntos", () => {
  it("la prueba 201 del día, aunque venga de otra IP, recibe 429; la basura no gasta cupo", async () => {
    config.recibe = true;
    vi.mocked(registrarSolicitud).mockResolvedValue({
      casoId: "c1",
      prioridadNivel: "MEDIO",
      categorias: [],
      fuenteTriage: "REGLAS",
      idempotente: false,
    });
    const desde = (ip: number, cuerpo: unknown) => {
      const r = req(cuerpo);
      r.headers.set("x-real-ip", `10.0.${Math.floor(ip / 200)}.${ip % 200}`);
      r.headers.set("x-forwarded-for", `10.0.${Math.floor(ip / 200)}.${ip % 200}`);
      return POST(r);
    };
    for (let i = 0; i < 30; i++) expect((await desde(i, {})).status).toBe(400);
    for (let i = 0; i < 200; i++) expect((await desde(i + 30, base)).status).toBe(201);
    const res = await desde(999, base);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/No se guardó nada/);
    expect(registrarSolicitud).toHaveBeenCalledTimes(200);
  });
});
