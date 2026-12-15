import { describe, it, expect, beforeEach, vi } from "vitest";

// El servicio REAL: en demo la guardia rechaza antes de cualquier acceso a la base, así que este
// test prueba el 422 de punta a punta (ruta + servicio) sin Postgres. Si la guardia se moviera
// después de un acceso a BD, el unit project fallaría aquí (BD inerte) en vez de dar 422.
// El modo demo es el default de PUENTE_MODO; se fija explícito para no depender del .env.
vi.stubEnv("PUENTE_MODO", "demo");

import { POST } from "../route";
import { _resetLimites } from "@/lib/ratelimit";

function req(body: unknown) {
  return new Request("http://localhost/api/solicitudes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
const base = { texto: "necesitamos agua", codMpio: "66001", viaIntake: "TERCERO" };

beforeEach(() => _resetLimites());

describe("POST /api/solicitudes en modo demo", () => {
  it.each([
    ["teléfono", { ...base, contacto: { telefono: "3001234567" } }, "contacto.telefono"],
    ["nombre", { ...base, contacto: { nombre: "Ana Pérez" } }, "contacto.nombre"],
    ["dirección", { ...base, contacto: { direccionExacta: "algo" } }, "contacto.direccionExacta"],
    ["teléfono en texto libre", { ...base, texto: "llamen al 300 123 4567" }, "texto"],
    ["cédula en texto libre", { ...base, texto: "mi cédula es 1.234.567.890" }, "texto"],
    ["correo en texto libre", { ...base, texto: "escribanme a ana@correo.com" }, "texto"],
  ])("422 con %s y mensaje claro", async (_n, cuerpo, campo) => {
    const res = await POST(req(cuerpo));
    expect(res.status).toBe(422);
    const j = await res.json();
    expect(j.codigo).toBe("DATOS_PERSONALES_EN_DEMO");
    expect(j.error).toMatch(/demostración/);
    expect(j.errores.map((e: { campo: string }) => e.campo)).toContain(campo);
    expect(JSON.stringify(j)).not.toMatch(/3001234567|1\.234\.567\.890|ana@correo/);
  });
});
