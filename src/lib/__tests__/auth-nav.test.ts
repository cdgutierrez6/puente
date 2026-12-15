import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * TC-AUTH-NAV: navegación con autenticación. La mitad "proxy" (sin sesión -> /ingresar, rutas
 * privadas) está en src/__tests__/proxy.test.ts; aquí va la mitad del SERVIDOR: el guard del
 * layout de /panel (defensa en profundidad), el logout y la página /ingresar.
 */

class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(`REDIRECT:${destino}`);
  }
}

const mocks = vi.hoisted(() => ({
  sesionVigente: vi.fn(),
  auth: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (destino: string): never => {
    throw new Redireccion(destino);
  },
}));
vi.mock("next-auth", () => ({ AuthError: class AuthError extends Error {} }));
vi.mock("@/lib/usuario-vigente", () => ({ sesionVigente: mocks.sesionVigente }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth, signIn: mocks.signIn, signOut: mocks.signOut }));
vi.mock("@/components/SimulacroBanner", () => ({ SimulacroBanner: () => null }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/core/coordinacion/servicio", () => ({}));
vi.mock("@/core/organizaciones/aprobacion", () => ({}));
vi.mock("@/core/relay/cierre", () => ({}));

import PanelLayout from "@/app/panel/layout";

async function destinoDe(promesa: Promise<unknown>): Promise<string | null> {
  try {
    await promesa;
    return null;
  } catch (e) {
    if (e instanceof Redireccion) return e.destino;
    throw e;
  }
}

beforeEach(() => {
  for (const m of Object.values(mocks)) m.mockReset();
});

describe("TC-AUTH-NAV 2: sin sesión en ruta privada", () => {
  it("el layout de /panel redirige a /ingresar si no hay usuario vigente", async () => {
    mocks.sesionVigente.mockResolvedValue(null);
    expect(await destinoDe(PanelLayout({ children: null }))).toBe("/ingresar");
  });

  it.each(["PUBLICO", "ROL_INVENTADO", undefined])("rol %s no entra (allowlist, falla cerrado)", async (rol) => {
    mocks.sesionVigente.mockResolvedValue({ id: "u1", rol, organizacionId: null });
    expect(await destinoDe(PanelLayout({ children: null }))).toBe("/ingresar");
  });

  it.each(["VOLUNTARIO", "COORDINADOR", "ADMIN"])("rol %s entra", async (rol) => {
    mocks.sesionVigente.mockResolvedValue({ id: "u1", rol, organizacionId: null });
    expect(await destinoDe(PanelLayout({ children: null }))).toBeNull();
  });
});

describe("TC-AUTH-NAV 4: sesión caducada o revocada durante el uso", () => {
  it("el JWT sigue firmado pero la cuenta ya no es vigente (suspendida/borrada): sale a /ingresar", async () => {
    // sesionVigente devuelve null cuando la BD dice suspendido o inexistente, aunque el JWT valga.
    mocks.sesionVigente.mockResolvedValueOnce({ id: "u1", rol: "VOLUNTARIO", organizacionId: null });
    expect(await destinoDe(PanelLayout({ children: null }))).toBeNull();
    mocks.sesionVigente.mockResolvedValueOnce(null);
    expect(await destinoDe(PanelLayout({ children: null }))).toBe("/ingresar");
  });

  it("un rol degradado en BD gana sobre el del JWT: PUBLICO sale aunque el token diga ADMIN", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", rol: "ADMIN" } });
    mocks.sesionVigente.mockResolvedValue({ id: "u1", rol: "PUBLICO", organizacionId: null });
    expect(await destinoDe(PanelLayout({ children: null }))).toBe("/ingresar");
  });
});

describe("TC-AUTH-NAV 3: logout", () => {
  it("salirAccion cierra la sesión y lleva a /ingresar", async () => {
    const { salirAccion } = await import("@/app/panel/acciones");
    await salirAccion();
    expect(mocks.signOut).toHaveBeenCalledWith({ redirectTo: "/ingresar" });
  });
});

describe("TC-AUTH-NAV 1: autenticado visita /ingresar", () => {
  it("redirige a /panel si ya hay sesión vigente", async () => {
    mocks.sesionVigente.mockResolvedValue({ id: "u1", rol: "VOLUNTARIO", organizacionId: null });
    mocks.auth.mockResolvedValue({ user: { id: "u1", rol: "VOLUNTARIO" } });
    const { default: IngresarPage } = await import("@/app/(auth)/ingresar/page");
    const destino = await destinoDe(IngresarPage({ searchParams: Promise.resolve({}) }) as unknown as Promise<unknown>);
    expect(destino).toBe("/panel");
  });

  async function ingresar(searchParams: Record<string, string> = {}) {
    const { default: IngresarPage } = await import("@/app/(auth)/ingresar/page");
    return destinoDe(IngresarPage({ searchParams: Promise.resolve(searchParams) }) as unknown as Promise<unknown>);
  }

  it("respeta ?redirigir= dentro de /panel", async () => {
    mocks.sesionVigente.mockResolvedValue({ id: "u1", rol: "COORDINADOR", organizacionId: null });
    expect(await ingresar({ redirigir: "/panel/tablero" })).toBe("/panel/tablero");
  });

  it("ignora un ?redirigir= fuera de /panel (open redirect)", async () => {
    mocks.sesionVigente.mockResolvedValue({ id: "u1", rol: "COORDINADOR", organizacionId: null });
    expect(await ingresar({ redirigir: "https://malo.example" })).toBe("/panel");
  });

  it("sin sesión vigente (suspendida/borrada) NO redirige: muestra el formulario", async () => {
    mocks.sesionVigente.mockResolvedValue(null);
    expect(await ingresar()).toBeNull();
  });

  it("rol sin acceso al panel (PUBLICO) NO redirige: evita el bucle /ingresar <-> /panel", async () => {
    mocks.sesionVigente.mockResolvedValue({ id: "u1", rol: "PUBLICO", organizacionId: null });
    expect(await ingresar()).toBeNull();
  });
});
