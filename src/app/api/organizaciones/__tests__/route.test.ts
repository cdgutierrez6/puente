import { vi, describe, it, expect, beforeEach } from "vitest";

// Mockeamos el servicio pero conservamos RegistroError real (la ruta hace instanceof).
vi.mock("@/core/organizaciones/registro", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/core/organizaciones/registro")>();
  return { ...actual, registrarOrganizacion: vi.fn() };
});

// Estos tests ejercen el registro de un despliegue REAL; el modo demo (que lo rechaza) tiene su test aparte.
vi.mock("@/lib/modo", () => ({ esModoDemo: () => false }));

import { POST } from "../route";
import { registrarOrganizacion, RegistroError } from "@/core/organizaciones/registro";
import { _resetLimites } from "@/lib/ratelimit";

const okMock = vi.mocked(registrarOrganizacion);

const bodyValido = {
  nombre: "Colectivo Prueba",
  contactoNombre: "Ana",
  email: "org@test.co",
  password: "clave-segura-123",
  descripcion: "Podemos aportar agua y logística en la zona.",
  categorias: ["AGUA_POTABLE"],
  zonaCobertura: [],
  acuerdoDatos: true,
};

function req(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/organizaciones", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  _resetLimites();
  okMock.mockReset();
});

describe("POST /api/organizaciones", () => {
  it("201 en registro exitoso", async () => {
    okMock.mockResolvedValue({ organizacionId: "org-1" });
    const res = await POST(req(bodyValido));
    expect(res.status).toBe(201);
    const j = await res.json();
    expect(j.data.organizacionId).toBe("org-1");
  });

  it("400 si el JSON está roto", async () => {
    const res = await POST(req("{no-json"));
    expect(res.status).toBe(400);
  });

  it("400 con errores de validación (sin categorías)", async () => {
    const res = await POST(req({ ...bodyValido, categorias: [] }));
    expect(res.status).toBe(400);
    const j = await res.json();
    expect(Array.isArray(j.errores)).toBe(true);
  });

  it("400 si no se acepta el tratamiento de datos (consentimiento)", async () => {
    const res = await POST(req({ ...bodyValido, acuerdoDatos: false }));
    expect(res.status).toBe(400);
    // No debe llegar al servicio: el borde rechaza el consentimiento faltante.
    expect(okMock).not.toHaveBeenCalled();
  });

  it("409 cuando el correo ya está en uso", async () => {
    okMock.mockRejectedValue(new RegistroError("EMAIL_EN_USO", "Ya existe una cuenta con ese correo."));
    const res = await POST(req(bodyValido));
    expect(res.status).toBe(409);
  });

  it("500 sin filtrar el detalle interno del error", async () => {
    okMock.mockRejectedValue(new Error("stack interno con secreto XYZ"));
    const res = await POST(req(bodyValido));
    expect(res.status).toBe(500);
    const j = await res.json();
    expect(JSON.stringify(j)).not.toContain("secreto");
  });

  it("429 al superar el límite por IP", async () => {
    okMock.mockResolvedValue({ organizacionId: "org-1" });
    let ultima = 0;
    for (let i = 0; i < 9; i++) {
      ultima = (await POST(req(bodyValido, { "x-real-ip": "9.9.9.9" }))).status;
    }
    expect(ultima).toBe(429);
  });
});
