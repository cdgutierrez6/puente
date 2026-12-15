import { describe, it, expect, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";

// auth.ts arrastra NextAuth + argon2 + Prisma: aquí solo se prueba la lógica de vigencia, y la
// sesión/BD se inyectan por parámetro.
vi.mock("../auth", () => ({ auth: vi.fn() }));
vi.mock("../db", () => ({ prisma: {} }));

import { usuarioVigente, sesionVigente, operadorVigente } from "../usuario-vigente";

function dbCon(fila: unknown): Pick<PrismaClient, "user"> {
  return { user: { findUnique: vi.fn().mockResolvedValue(fila) } } as never;
}

const ACTIVO = { id: "u1", rol: "COORDINADOR", organizacionId: "o1", suspendidoEn: null };

describe("usuarioVigente: la BD manda", () => {
  it("devuelve rol y organización ACTUALES de la BD", async () => {
    expect(await usuarioVigente("u1", dbCon(ACTIVO))).toEqual({ id: "u1", rol: "COORDINADOR", organizacionId: "o1" });
  });

  it("usuario suspendido -> null aunque tenga rol alto", async () => {
    expect(await usuarioVigente("u1", dbCon({ ...ACTIVO, suspendidoEn: new Date() }))).toBeNull();
  });

  it("usuario inexistente (borrado) -> null", async () => {
    expect(await usuarioVigente("u1", dbCon(null))).toBeNull();
  });

  it("id vacío -> null sin consultar la BD", async () => {
    const db = dbCon(ACTIVO);
    expect(await usuarioVigente("", db)).toBeNull();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("consulta solo los campos necesarios (nunca passwordHash)", async () => {
    const db = dbCon(ACTIVO);
    await usuarioVigente("u1", db);
    const arg = vi.mocked(db.user.findUnique).mock.calls[0]![0] as { select: Record<string, boolean> };
    expect(Object.keys(arg.select).sort()).toEqual(["id", "organizacionId", "rol", "suspendidoEn"]);
  });
});

describe("sesionVigente", () => {
  const sesionDe = (id: string | null) => () => Promise.resolve(id ? { user: { id } } : null);

  it("sin sesión -> null y no toca la BD", async () => {
    const db = dbCon(ACTIVO);
    expect(await sesionVigente({ sesion: sesionDe(null), db })).toBeNull();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("JWT válido de un usuario DEGRADADO: gana el rol de la BD, no el del token", async () => {
    const db = dbCon({ ...ACTIVO, rol: "VOLUNTARIO" });
    expect(await sesionVigente({ sesion: sesionDe("u1"), db })).toMatchObject({ rol: "VOLUNTARIO" });
  });

  it("JWT válido de un usuario SUSPENDIDO -> null", async () => {
    const db = dbCon({ ...ACTIVO, suspendidoEn: new Date() });
    expect(await sesionVigente({ sesion: sesionDe("u1"), db })).toBeNull();
  });

  it("falla CERRADO si la BD no responde (no se puede comprobar la suspensión)", async () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const db = { user: { findUnique: vi.fn().mockRejectedValue(new Error("db caída")) } } as never;
    expect(await sesionVigente({ sesion: sesionDe("u1"), db })).toBeNull();
    consola.mockRestore();
  });
});

describe("operadorVigente: guard de las rutas /api/panel", () => {
  const sesion = (id?: string) => async () => (id ? { user: { id } } : null);

  it.each(["VOLUNTARIO", "COORDINADOR", "ADMIN"])("%s activo -> usuario", async (rol) => {
    const r = await operadorVigente({ sesion: sesion("u1"), db: dbCon({ ...ACTIVO, rol }) });
    expect(r).toEqual({ id: "u1", rol, organizacionId: "o1" });
  });

  it("PUBLICO no opera el panel", async () => {
    expect(await operadorVigente({ sesion: sesion("u1"), db: dbCon({ ...ACTIVO, rol: "PUBLICO" }) })).toBeNull();
  });

  it("suspendido, borrado o anónimo -> null", async () => {
    expect(await operadorVigente({ sesion: sesion("u1"), db: dbCon({ ...ACTIVO, suspendidoEn: new Date() }) })).toBeNull();
    expect(await operadorVigente({ sesion: sesion("u1"), db: dbCon(null) })).toBeNull();
    expect(await operadorVigente({ sesion: sesion(), db: dbCon(ACTIVO) })).toBeNull();
  });

  it("rol desconocido en la BD (dato corrupto) -> null, fail-closed", async () => {
    expect(await operadorVigente({ sesion: sesion("u1"), db: dbCon({ ...ACTIVO, rol: "SUPERUSUARIO" }) })).toBeNull();
  });
});
