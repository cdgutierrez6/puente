import { describe, it, expect } from "vitest";
import type { PrismaClient, NivelVerificacionOrg } from "@prisma/client";
import { rolSuficiente, puedeOperar, esPrivilegiado } from "../permisos";

describe("rolSuficiente (invariante frágil: falla CERRADO)", () => {
  it("un rol ausente/desconocido NO alcanza ningún mínimo (undefined < n === false)", () => {
    expect(rolSuficiente(undefined, "VOLUNTARIO")).toBe(false);
    expect(rolSuficiente(null, "VOLUNTARIO")).toBe(false);
    // Un valor fuera del enum (JWT viejo/malformado) tampoco pasa.
    expect(rolSuficiente("FANTASMA" as never, "VOLUNTARIO")).toBe(false);
  });

  it("respeta la jerarquía PUBLICO < VOLUNTARIO < COORDINADOR < ADMIN", () => {
    expect(rolSuficiente("PUBLICO", "VOLUNTARIO")).toBe(false);
    expect(rolSuficiente("VOLUNTARIO", "VOLUNTARIO")).toBe(true);
    expect(rolSuficiente("VOLUNTARIO", "COORDINADOR")).toBe(false);
    expect(rolSuficiente("COORDINADOR", "COORDINADOR")).toBe(true);
    expect(rolSuficiente("ADMIN", "COORDINADOR")).toBe(true);
  });
});

describe("esPrivilegiado", () => {
  it("solo COORDINADOR/ADMIN", () => {
    expect(esPrivilegiado("ADMIN")).toBe(true);
    expect(esPrivilegiado("COORDINADOR")).toBe(true);
    expect(esPrivilegiado("VOLUNTARIO")).toBe(false);
    expect(esPrivilegiado("PUBLICO")).toBe(false);
  });
});

/** Fake mínimo de Prisma: solo organizacion.findUnique, con el nivel que se le indique. */
function fakeDb(nivel: NivelVerificacionOrg | null): PrismaClient {
  return {
    organizacion: {
      findUnique: async () => (nivel === null ? null : { nivelVerificacion: nivel }),
    },
  } as unknown as PrismaClient;
}

describe("puedeOperar (falla CERRADO)", () => {
  it("privilegiado opera sin consultar la org", async () => {
    // db que explota si se consulta: no debe llamarse para un coordinador.
    const db = { organizacion: { findUnique: async () => { throw new Error("no debió consultar"); } } } as unknown as PrismaClient;
    expect(await puedeOperar({ rol: "COORDINADOR", organizacionId: null }, db)).toBe(true);
    expect(await puedeOperar({ rol: "ADMIN", organizacionId: "x" }, db)).toBe(true);
  });

  it("voluntario sin org → false", async () => {
    expect(await puedeOperar({ rol: "VOLUNTARIO", organizacionId: null }, fakeDb(null))).toBe(false);
  });

  it("voluntario de org NO_VERIFICADA (pendiente) → false", async () => {
    expect(await puedeOperar({ rol: "VOLUNTARIO", organizacionId: "o1" }, fakeDb("NO_VERIFICADA"))).toBe(false);
  });

  it("voluntario cuya org no existe → false", async () => {
    expect(await puedeOperar({ rol: "VOLUNTARIO", organizacionId: "o1" }, fakeDb(null))).toBe(false);
  });

  it("voluntario de org BASICA / VERIFICADA_ALTA → true", async () => {
    expect(await puedeOperar({ rol: "VOLUNTARIO", organizacionId: "o1" }, fakeDb("BASICA"))).toBe(true);
    expect(await puedeOperar({ rol: "VOLUNTARIO", organizacionId: "o1" }, fakeDb("VERIFICADA_ALTA"))).toBe(true);
  });
});
