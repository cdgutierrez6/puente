import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/core/organizaciones/registro", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/core/organizaciones/registro")>();
  return { ...actual, registrarOrganizacion: vi.fn() };
});

import { POST } from "../route";
import { registrarOrganizacion } from "@/core/organizaciones/registro";
import { _fijarLimitador, _resetLimites } from "@/lib/ratelimit";

const registrar = vi.mocked(registrarOrganizacion);

beforeEach(() => {
  _resetLimites();
  registrar.mockReset();
});
afterEach(() => _fijarLimitador(null));

describe("POST /api/organizaciones: falla cerrado", () => {
  it("503 con Retry-After y sin registrar si el limitador cae", async () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
    _fijarLimitador({ consumir: () => Promise.reject(new Error("pg caído")) });
    const res = await POST(
      new Request("http://localhost/api/organizaciones", { method: "POST", body: "{}", headers: { "x-real-ip": "203.0.113.1" } }),
    );
    expect(res.status).toBe(503);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(registrar).not.toHaveBeenCalled();
    consola.mockRestore();
  });
});
