import { vi, describe, it, expect, beforeEach } from "vitest";

// R3.0: en demo la ruta rechaza con 403; estas pruebas cubren el comportamiento de piloto/producción,
// que NO cambia. Se simula "no demo" en vez de fijar el entorno: piloto exige otras variables (DPA, etc.).
vi.mock("@/lib/modo", () => ({ esModoDemo: () => false }));

// Mockeamos el servicio pero conservamos IntakeError real (la ruta hace instanceof).
vi.mock("@/core/intake/servicio", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/core/intake/servicio")>();
  return { ...actual, registrarSolicitud: vi.fn() };
});

import { POST } from "../route";
import { registrarSolicitud, IntakeError } from "@/core/intake/servicio";
import { _resetLimites } from "@/lib/ratelimit";

const okMock = vi.mocked(registrarSolicitud);

const bodyValido = { texto: "necesitamos agua", codMpio: "66001", viaIntake: "TERCERO" };
const okResp = {
  casoId: "id-1",
  prioridadNivel: "MEDIO",
  categorias: ["AGUA_POTABLE"],
  fuenteTriage: "REGLAS",
  idempotente: false,
};

function req(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/solicitudes", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  _resetLimites();
  okMock.mockReset();
});

describe("POST /api/solicitudes", () => {
  it("201 en éxito nuevo", async () => {
    okMock.mockResolvedValue(okResp);
    const res = await POST(req(bodyValido));
    expect(res.status).toBe(201);
  });

  it("200 cuando es idempotente", async () => {
    okMock.mockResolvedValue({ ...okResp, idempotente: true });
    const res = await POST(req(bodyValido));
    expect(res.status).toBe(200);
  });

  it("400 si el JSON está roto", async () => {
    const res = await POST(req("{no-json"));
    expect(res.status).toBe(400);
  });

  it("400 con errores de validación", async () => {
    const res = await POST(req({ texto: "ab", codMpio: "1", viaIntake: "TERCERO" }));
    expect(res.status).toBe(400);
    const j = await res.json();
    expect(Array.isArray(j.errores)).toBe(true);
  });

  it("400 si la Idempotency-Key es inválida", async () => {
    const res = await POST(req(bodyValido, { "Idempotency-Key": "corta" }));
    expect(res.status).toBe(400);
  });

  it("la Idempotency-Key exige 22+ caracteres (de ella se deriva el token de seguimiento)", async () => {
    okMock.mockResolvedValue(okResp);
    const corta = await POST(req(bodyValido, { "Idempotency-Key": "a".repeat(21) }));
    expect(corta.status).toBe(400);
    const justa = await POST(req(bodyValido, { "Idempotency-Key": "a".repeat(22) }));
    expect(justa.status).toBe(201);
  });

  it("422 con detalle por campo cuando el servicio rechaza datos personales en demo", async () => {
    okMock.mockRejectedValue(
      new IntakeError("DATOS_PERSONALES_EN_DEMO", "no datos", [{ campo: "contacto.telefono", mensaje: "no" }]),
    );
    const res = await POST(req(bodyValido));
    expect(res.status).toBe(422);
    const j = await res.json();
    expect(j.codigo).toBe("DATOS_PERSONALES_EN_DEMO");
    expect(j.errores).toEqual([{ campo: "contacto.telefono", mensaje: "no" }]);
  });

  it("422 municipio inválido", async () => {
    okMock.mockRejectedValue(new IntakeError("MUNICIPIO_INVALIDO", "no existe"));
    expect((await POST(req(bodyValido))).status).toBe(422);
  });

  it("503 sin incidente activo", async () => {
    okMock.mockRejectedValue(new IntakeError("NO_INCIDENTE_ACTIVO", "no hay"));
    expect((await POST(req(bodyValido))).status).toBe(503);
  });

  it("409 clave reusada", async () => {
    okMock.mockRejectedValue(new IntakeError("CLAVE_REUSADA", "reuso"));
    const res = await POST(req(bodyValido, { "Idempotency-Key": "clave-valida-1234567890" }));
    expect(res.status).toBe(409);
  });

  it("500 sin filtrar el detalle interno", async () => {
    okMock.mockRejectedValue(new Error("stack interno con secreto XYZ"));
    const res = await POST(req(bodyValido));
    expect(res.status).toBe(500);
    const j = await res.json();
    expect(JSON.stringify(j)).not.toContain("secreto");
  });

  it("429 al superar el límite por IP", async () => {
    okMock.mockResolvedValue(okResp);
    let ultima = 0;
    for (let i = 0; i < 21; i++) {
      ultima = (await POST(req(bodyValido, { "x-real-ip": "9.9.9.9" }))).status;
    }
    expect(ultima).toBe(429);
  });
});
