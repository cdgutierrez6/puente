import { describe, it, expect } from "vitest";
import { verificarInvarianteMunicipioGeoUnidad } from "../invariante";

const m = (codDane: string, lat: number | null = 1, lng: number | null = 2) => ({ codDane, lat, lng });
const u = (legacyCodDane: string | null, lat: number | null = 1, lng: number | null = 2, validoHasta: Date | null = null) => ({
  legacyCodDane,
  lat,
  lng,
  validoHasta,
});

describe("invariante Municipio <-> GeoUnidad", () => {
  it("sin violaciones cuando todo municipio tiene exactamente una unidad con el mismo centroide", () => {
    expect(verificarInvarianteMunicipioGeoUnidad([m("05001"), m("66001", null, null)], [u("05001"), u("66001", null, null)])).toEqual([]);
  });

  it("las unidades sin legacyCodDane (país, departamentos, otros países) no cuentan", () => {
    expect(verificarInvarianteMunicipioGeoUnidad([m("05001")], [u("05001"), u(null), u(null)])).toEqual([]);
  });

  it("detecta un municipio sin unidad", () => {
    expect(verificarInvarianteMunicipioGeoUnidad([m("05001"), m("66001")], [u("05001")])).toEqual([
      { tipo: "municipio-sin-unidad", codDane: "66001" },
    ]);
  });

  it("detecta dos unidades para el mismo municipio (rompe el 1:1)", () => {
    expect(verificarInvarianteMunicipioGeoUnidad([m("05001")], [u("05001"), u("05001")])).toEqual([
      { tipo: "municipio-con-varias-unidades", codDane: "05001" },
    ]);
  });

  it("detecta una unidad vigente sin municipio, pero tolera una retirada (validoHasta)", () => {
    expect(verificarInvarianteMunicipioGeoUnidad([], [u("99999")])).toEqual([{ tipo: "unidad-sin-municipio", codDane: "99999" }]);
    expect(verificarInvarianteMunicipioGeoUnidad([], [u("99999", 1, 2, new Date())])).toEqual([]);
  });

  it("detecta centroides distintos, incluido null vs número", () => {
    expect(verificarInvarianteMunicipioGeoUnidad([m("05001", 6.2, -75.5)], [u("05001", 6.3, -75.5)])).toHaveLength(1);
    expect(verificarInvarianteMunicipioGeoUnidad([m("05001", null, null)], [u("05001", 0, 0)])).toEqual([
      { tipo: "centroide-distinto", codDane: "05001" },
    ]);
  });
});
