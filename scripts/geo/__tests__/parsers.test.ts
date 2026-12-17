import { describe, expect, it } from "vitest";
import { codigoPadreAdm1, paisDeCodigo, parsearAdmin1, parsearAdmin2, parsearCountryInfo } from "../parsear-geonames";
import { parsearCoordenadaDane, parsearMunicipiosDane } from "../parsear-dane";

const COUNTRY_INFO = [
  "#ISO\tISO3\t...",
  "CO\tCOL\t170\tCO\tColombia\tBogota\t1138910\t50882884\tSA\t.co\tCOP\tPeso\t57\t######\t^(\\d{6})$\tes-CO\t3686110\tEC,PE\t",
  "XX\tXXX\t0\tXX\t\tNada\t0\t0\tAF\t\t\t\t\t\t\t\t0\t\t",
  "",
].join("\n");

describe("parsers GeoNames", () => {
  it("countryInfo: lee ISO, nombre e id; cuenta la línea mala sin ocultarla", () => {
    const r = parsearCountryInfo(COUNTRY_INFO);
    expect(r.filas).toEqual([{ iso2: "CO", nombre: "Colombia", geonameId: "3686110" }]);
    expect(r.descartadas).toBe(1);
  });

  it("admin1 y admin2 distinguen su nivel por la forma del código", () => {
    const a1 = "CO.34\tValle del Cauca\tValle del Cauca\t3666760\nCO.34.001\tx\tx\t1";
    expect(parsearAdmin1(a1).filas).toHaveLength(1);
    expect(parsearAdmin1(a1).descartadas).toBe(1);
    const a2 = "CO.34.001\tCali\tCali\t3687925\nCO.34\tx\tx\t1";
    expect(parsearAdmin2(a2).filas).toEqual([{ codigo: "CO.34.001", nombre: "Cali", geonameId: "3687925" }]);
    expect(parsearAdmin2(a2).descartadas).toBe(1);
  });

  it("conserva (no descarta) una unidad con nombre vacío para que el gate la cuente", () => {
    expect(parsearAdmin2("CO.34.002\t\t\t99").filas[0].nombre).toBe("");
  });

  it("deriva país y ADM1 padre del código", () => {
    expect(paisDeCodigo("CO.34.001")).toBe("CO");
    expect(codigoPadreAdm1("CO.34.001")).toBe("CO.34");
  });
});

describe("parsers DANE", () => {
  it("convierte coma decimal a número y rechaza basura", () => {
    expect(parsearCoordenadaDane("-75,581775")).toBeCloseTo(-75.581775);
    expect(parsearCoordenadaDane("")).toBeNull();
    expect(parsearCoordenadaDane(undefined)).toBeNull();
    expect(parsearCoordenadaDane("abc")).toBeNull();
  });

  it("valida códigos DANE (2 y 5 dígitos) y cuenta lo descartado", () => {
    const r = parsearMunicipiosDane([
      { cod_dpto: "05", dpto: "ANTIOQUIA", cod_mpio: "05001", nom_mpio: "MEDELLÍN", latitud: "6,24", longitud: "-75,58" },
      { cod_dpto: "5", dpto: "X", cod_mpio: "5001", nom_mpio: "MAL" },
    ]);
    expect(r.filas).toHaveLength(1);
    expect(r.filas[0]).toMatchObject({ codMpio: "05001", lat: 6.24, lng: -75.58 });
    expect(r.descartadas).toBe(1);
  });

  it("falla claro si la respuesta no es un arreglo", () => {
    expect(() => parsearMunicipiosDane({ error: true })).toThrow(/arreglo/);
  });
});
