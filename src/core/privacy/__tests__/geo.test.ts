import { describe, it, expect } from "vitest";
import { coarsearGeo, detectarCosecha, GRID_GRADOS } from "../geo";

describe("coarsearGeo — anonimización espacial", () => {
  it("redondea a la celda de cuadrícula y no expone el punto exacto", () => {
    const { geoCoarse, latCoarse, lngCoarse } = coarsearGeo(4.804985, -75.719711);
    // Redondeado a 0.01°
    expect(latCoarse).toBeCloseTo(4.8, 6);
    expect(lngCoarse).toBeCloseTo(-75.72, 6);
    expect(geoCoarse).toBe("4.80,-75.72");
  });

  it("dos puntos dentro de la misma celda colapsan al mismo identificador", () => {
    const a = coarsearGeo(4.801, -75.718);
    const b = coarsearGeo(4.804, -75.716);
    expect(a.geoCoarse).toBe(b.geoCoarse);
  });

  it("la celda tiene el tamaño declarado", () => {
    expect(GRID_GRADOS).toBe(0.01);
  });

  it("funciona con coordenadas negativas (Colombia tiene latitudes sur, ej. Leticia)", () => {
    const { latCoarse, lngCoarse, geoCoarse } = coarsearGeo(-4.215, -69.941);
    expect(latCoarse).toBeCloseTo(-4.21, 6); // Math.round(-4.215/0.01)*0.01 = -4.21 (round hacia +∞)
    expect(lngCoarse).toBeCloseTo(-69.94, 6);
    expect(geoCoarse).toBe("-4.21,-69.94");
  });

  it("el string geoCoarse coincide exactamente con la celda (no filtra dígitos de más)", () => {
    const { latCoarse, lngCoarse, geoCoarse } = coarsearGeo(4.809999, -75.717777);
    expect(geoCoarse).toBe(`${latCoarse.toFixed(2)},${lngCoarse.toFixed(2)}`);
  });
});

describe("detectarCosecha — anti-cosecha de contactos", () => {
  const ahora = new Date("2026-09-03T12:00:00Z");

  it("congela cuando se supera el umbral en la ventana", () => {
    const recientes = Array.from({ length: 6 }, (_, i) => new Date(ahora.getTime() - i * 60_000));
    const r = detectarCosecha(recientes, ahora, 30, 5);
    expect(r.conteoEnVentana).toBe(6);
    expect(r.congelar).toBe(true);
  });

  it("no congela si las revelaciones están fuera de la ventana", () => {
    const viejas = Array.from({ length: 10 }, (_, i) => new Date(ahora.getTime() - (i + 60) * 60_000));
    const r = detectarCosecha(viejas, ahora, 30, 5);
    expect(r.conteoEnVentana).toBe(0);
    expect(r.congelar).toBe(false);
  });
});
