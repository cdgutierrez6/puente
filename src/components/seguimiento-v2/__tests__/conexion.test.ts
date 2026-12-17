import { describe, expect, it } from "vitest";
import { esConexionLenta, vistaInicial } from "../conexion";

describe("vista inicial del mapa según la conexión", () => {
  it.each(["slow-2g", "2g", "3g"])("con %s empieza por la lista", (effectiveType) => {
    expect(vistaInicial({ effectiveType })).toBe("lista");
  });
  it("con 'ahorrar datos' empieza por la lista aunque la red sea buena", () => {
    expect(vistaInicial({ saveData: true, effectiveType: "4g" })).toBe("lista");
  });
  it("con 4g empieza por el mapa", () => {
    expect(vistaInicial({ effectiveType: "4g" })).toBe("mapa");
  });
  it("sin dato del navegador (Safari, Firefox, servidor) no asume lentitud", () => {
    expect(esConexionLenta(undefined)).toBe(false);
    expect(esConexionLenta(null)).toBe(false);
    expect(esConexionLenta({})).toBe(false);
  });
});
