import { describe, it, expect, beforeEach, vi } from "vitest";

// Capturamos la config que auth.ts le pasa a NextAuth/Credentials para invocar `authorize`
// directamente: es la unidad con la lógica de login y no requiere levantar Auth.js.
const capturado = vi.hoisted(() => ({ authorize: null as null | ((c: unknown, r: Request) => Promise<unknown>) }));

vi.mock("next-auth", () => ({ default: () => ({ handlers: {}, auth: vi.fn(), signIn: vi.fn(), signOut: vi.fn() }) }));
vi.mock("next-auth/providers/credentials", () => ({
  default: (cfg: { authorize: (c: unknown, r: Request) => Promise<unknown> }) => {
    capturado.authorize = cfg.authorize;
    return cfg;
  },
}));
vi.mock("../auth.config", () => ({ authConfig: {} }));
vi.mock("../db", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("../password", () => ({
  hashearPassword: vi.fn().mockResolvedValue("h"),
  verificarPassword: vi.fn(),
}));

import { prisma } from "../db";
import { verificarPassword } from "../password";
import { _resetLimites, _fijarLimitador } from "../ratelimit";

const findUnique = vi.mocked(prisma.user.findUnique);
const verificar = vi.mocked(verificarPassword);

const usuario = { id: "u1", email: "foo@x.com", nombre: "Foo", rol: "VOLUNTARIO", organizacionId: null, passwordHash: "hash", suspendidoEn: null };

function peticion(ip: string) {
  return new Request("http://localhost/api/auth/callback/credentials", { method: "POST", headers: { "x-real-ip": ip } });
}

async function login(email: string, ip = "203.0.113.7") {
  await import("../auth");
  return capturado.authorize!({ email, password: "clave" }, peticion(ip));
}

beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  findUnique.mockReset();
  verificar.mockReset();
  findUnique.mockResolvedValue(usuario as never);
  verificar.mockResolvedValue(true);
});

describe("login: email normalizado", () => {
  it("'Foo@x.com ' inicia sesión y se busca el usuario por 'foo@x.com'", async () => {
    const r = await login("  Foo@x.com ");
    expect(r).toMatchObject({ id: "u1" });
    expect(findUnique).toHaveBeenCalledWith({ where: { email: "foo@x.com" } });
  });

  it("variantes de mayúsculas comparten el contador del email (10 intentos en total)", async () => {
    verificar.mockResolvedValue(false);
    const variantes = ["foo@x.com", "FOO@x.com", "Foo@X.com", "foo@x.COM", " foo@x.com"];
    // IPs distintas: solo el contador por email puede frenarlas.
    for (let i = 0; i < 10; i++) await login(variantes[i % variantes.length]!, `198.51.100.${i + 1}`);
    verificar.mockResolvedValue(true);
    findUnique.mockClear();
    expect(await login("fOO@x.com", "198.51.100.200")).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
  });
});

describe("login: doble clave", () => {
  it("una IP que prueba muchas cuentas se bloquea tras 30 intentos", async () => {
    verificar.mockResolvedValue(false);
    for (let i = 0; i < 30; i++) await login(`victima${i}@x.com`, "203.0.113.50");
    findUnique.mockClear();
    verificar.mockResolvedValue(true);
    expect(await login("otra@x.com", "203.0.113.50")).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
    // Otra IP sigue pudiendo entrar.
    expect(await login("foo@x.com", "203.0.113.51")).toMatchObject({ id: "u1" });
  });

  it("una IP ya bloqueada no gasta el cupo del email", async () => {
    verificar.mockResolvedValue(false);
    for (let i = 0; i < 30; i++) await login(`n${i}@x.com`, "203.0.113.60");
    for (let i = 0; i < 5; i++) await login("foo@x.com", "203.0.113.60"); // bloqueados por IP
    verificar.mockResolvedValue(true);
    // Desde otra IP el email conserva su cupo completo.
    expect(await login("foo@x.com", "203.0.113.61")).toMatchObject({ id: "u1" });
  });

  it("falla CERRADO: si el limitador cae nadie inicia sesión y no se consulta la BD", async () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
    _fijarLimitador({ consumir: () => Promise.reject(new Error("db caída")) });
    expect(await login("foo@x.com")).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
    consola.mockRestore();
  });

  it("credenciales mal formadas se rechazan sin consumir cupo ni consultar la BD", async () => {
    expect(await login("no-es-correo")).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
  });
});

describe("login: cuenta suspendida", () => {
  it("no emite sesión aunque la clave sea correcta", async () => {
    findUnique.mockResolvedValue({ ...usuario, suspendidoEn: new Date() } as never);
    expect(await login("foo@x.com")).toBeNull();
  });

  it("verifica la clave igual (misma latencia que una clave errónea: no filtra el estado)", async () => {
    findUnique.mockResolvedValue({ ...usuario, suspendidoEn: new Date() } as never);
    await login("foo@x.com");
    expect(verificar).toHaveBeenCalledTimes(1);
  });

  it("usuario activo sigue entrando", async () => {
    expect(await login("foo@x.com")).toMatchObject({ id: "u1" });
  });
});
