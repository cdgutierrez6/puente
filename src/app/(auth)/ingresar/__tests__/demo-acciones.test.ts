import { describe, it, expect, beforeEach, vi } from "vitest";

const m = vi.hoisted(() => {
  class AuthErrorFalso extends Error {
    type = "CredentialsSignin";
  }
  return {
    AuthErrorFalso,
    signIn: vi.fn(),
    esModoDemo: vi.fn(),
    password: { valor: undefined as string | undefined },
  };
});
const { AuthErrorFalso } = m;

vi.mock("next-auth", () => ({ AuthError: m.AuthErrorFalso }));
vi.mock("@/lib/auth", () => ({ signIn: m.signIn }));
vi.mock("@/lib/modo", () => ({ esModoDemo: m.esModoDemo }));
vi.mock("@/lib/env", () => ({
  getServerEnv: () => ({ DEMO_COORD_PASSWORD: m.password.valor }),
}));
vi.mock("@/app/panel/acciones", () => ({}));

import { entrarComoDemo } from "../demo-acciones";
import { EMAIL_COORDINADOR_DEMO } from "@/core/demo/constantes";

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  m.esModoDemo.mockReturnValue(true);
  m.password.valor = "clave-de-ejemplo-larga";
});

describe("entrarComoDemo", () => {
  it.each(["piloto", "produccion"])(
    "falla CERRADO fuera de demo (%s): no consulta Auth.js",
    async () => {
      m.esModoDemo.mockReturnValue(false);
      const r = await entrarComoDemo();
      expect(r.ok).toBe(false);
      expect(m.signIn).not.toHaveBeenCalled();
    },
  );

  it("en demo inicia sesión como el coordinador de ejemplo y manda a /panel", async () => {
    await entrarComoDemo();
    expect(m.signIn).toHaveBeenCalledWith("credentials", {
      email: EMAIL_COORDINADOR_DEMO,
      password: "clave-de-ejemplo-larga",
      redirectTo: "/panel",
    });
  });

  it("sin DEMO_COORD_PASSWORD falla cerrado y no intenta entrar", async () => {
    m.password.valor = undefined;
    expect((await entrarComoDemo()).ok).toBe(false);
    expect(m.signIn).not.toHaveBeenCalled();
  });

  it("credenciales rechazadas -> error genérico que no revela la contraseña", async () => {
    m.signIn.mockRejectedValue(new AuthErrorFalso("x"));
    const r = await entrarComoDemo();
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain("clave-de-ejemplo-larga");
  });

  it("el redirect de éxito (y errores no-Auth) se relanzan", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    m.signIn.mockRejectedValue(redirect);
    await expect(entrarComoDemo()).rejects.toBe(redirect);
  });

  it("la acción no acepta parámetros: nada del cliente puede elegir usuario o clave", () => {
    expect(entrarComoDemo.length).toBe(0);
  });
});
