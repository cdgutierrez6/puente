import { describe, expect, it } from "vitest";
import { hashearPassword, verificarPassword } from "../password";

// Argon2 real (no mock): el valor de estos tests es comprobar el contrato con la librería nativa.
describe("password (argon2id)", () => {
  it("el hash es argon2id y no contiene la contraseña en claro", async () => {
    const h = await hashearPassword("clave-larga-de-prueba-1");
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(h).not.toContain("clave-larga-de-prueba-1");
  });

  it("verifica la contraseña correcta y rechaza una incorrecta", async () => {
    const h = await hashearPassword("clave-larga-de-prueba-1");
    expect(await verificarPassword(h, "clave-larga-de-prueba-1")).toBe(true);
    expect(await verificarPassword(h, "clave-larga-de-prueba-2")).toBe(false);
    expect(await verificarPassword(h, "")).toBe(false);
  });

  it("la misma contraseña produce hashes distintos (sal aleatoria)", async () => {
    const [a, b] = await Promise.all([hashearPassword("misma-clave-123"), hashearPassword("misma-clave-123")]);
    expect(a).not.toBe(b);
    expect(await verificarPassword(a, "misma-clave-123")).toBe(true);
    expect(await verificarPassword(b, "misma-clave-123")).toBe(true);
  });

  it.each(["", "no-es-un-hash", "$argon2id$v=19$m=1,t=1,p=1$corrupto$corrupto"])(
    "un hash corrupto (%j) devuelve false en vez de lanzar",
    async (corrupto) => {
      await expect(verificarPassword(corrupto, "cualquiera")).resolves.toBe(false);
    },
  );

  it("distingue mayúsculas y espacios finales", async () => {
    const h = await hashearPassword("Clave Con Espacio ");
    expect(await verificarPassword(h, "clave con espacio ")).toBe(false);
    expect(await verificarPassword(h, "Clave Con Espacio")).toBe(false);
  });
});
