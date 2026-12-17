import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { CUPO_TELEFONOS_FICTICIOS, TOKEN_SEGUIMIENTO_DEMO, esTelefonoFicticio, idDemo, telefonoFicticio } from "../constantes";
import { esTokenSeguimientoValido } from "../../../lib/ratelimit-claves";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("idDemo", () => {
  it("es determinista y tiene forma de UUID v5 (válido para columnas @db.Uuid)", () => {
    expect(idDemo("caso:66001:0")).toBe(idDemo("caso:66001:0"));
    expect(idDemo("caso:66001:0")).toMatch(UUID);
  });

  it("claves distintas dan ids distintos", () => {
    expect(idDemo("caso:a")).not.toBe(idDemo("caso:b"));
  });

  it("propiedad: cualquier clave produce un UUID bien formado", () => {
    fc.assert(fc.property(fc.string(), (clave) => UUID.test(idDemo(clave))));
  });
});

describe("teléfonos ficticios", () => {
  it("propiedad: todo teléfono generado cae en el rango ficticio", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: CUPO_TELEFONOS_FICTICIOS - 1 }), (i) => esTelefonoFicticio(telefonoFicticio(i))),
    );
  });

  it("rechaza índices fuera del cupo (no se puede salir del rango por accidente)", () => {
    expect(() => telefonoFicticio(-1)).toThrow(RangeError);
    expect(() => telefonoFicticio(CUPO_TELEFONOS_FICTICIOS)).toThrow(RangeError);
    expect(() => telefonoFicticio(1.5)).toThrow(RangeError);
  });

  it("esTelefonoFicticio rechaza números reales, formatos distintos y los bordes del rango", () => {
    expect(esTelefonoFicticio("3000000000")).toBe(true);
    expect(esTelefonoFicticio("3000000999")).toBe(true);
    expect(esTelefonoFicticio("3000001000")).toBe(false);
    expect(esTelefonoFicticio("2999999999")).toBe(false);
    expect(esTelefonoFicticio("3105551234")).toBe(false);
    expect(esTelefonoFicticio("+573000000001")).toBe(false);
    expect(esTelefonoFicticio("")).toBe(false);
  });
});

describe("TOKEN_SEGUIMIENTO_DEMO", () => {
  // Regresión real: con un token de 46 caracteres la página abría pero el POST del hilo daba 404,
  // porque la ruta valida el formato (43 caracteres base64url) ANTES de buscar el caso.
  it("cumple el formato que exige la ruta de seguimiento, para que el recorrido pueda responder", () => {
    expect(esTokenSeguimientoValido(TOKEN_SEGUIMIENTO_DEMO)).toBe(true);
  });
});
