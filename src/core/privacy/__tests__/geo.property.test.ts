import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { coarsearGeo, detectarCosecha, GRID_GRADOS } from "../geo";

/**
 * Propiedades del difuminado geográfico: la geo pública NUNCA puede acercarse más que una celda
 * al punto exacto, y re-difuminar un punto ya difuminado no debe moverlo (si lo moviera, dos
 * lecturas del mismo caso caerían en celdas distintas y el agrupado k-anónimo se rompería).
 */
const NUM_RUNS = 100;
// Holgura para el error de coma flotante de Math.round(x/grid)*grid.
const EPS = 1e-9;

const lat = fc.double({ min: -90, max: 90, noNaN: true });
const lng = fc.double({ min: -180, max: 180, noNaN: true });

describe("coarsearGeo — propiedades", () => {
  it("es idempotente: difuminar el centro de celda devuelve la misma celda", () => {
    fc.assert(
      fc.property(lat, lng, (a, b) => {
        const una = coarsearGeo(a, b);
        const dos = coarsearGeo(una.latCoarse, una.lngCoarse);
        expect(dos.geoCoarse).toBe(una.geoCoarse);
        expect(dos.latCoarse).toBeCloseTo(una.latCoarse, 9);
        expect(dos.lngCoarse).toBeCloseTo(una.lngCoarse, 9);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("está acotado: el centro dista a lo sumo media celda del punto exacto", () => {
    fc.assert(
      fc.property(lat, lng, (a, b) => {
        const r = coarsearGeo(a, b);
        expect(Math.abs(r.latCoarse - a)).toBeLessThanOrEqual(GRID_GRADOS / 2 + EPS);
        expect(Math.abs(r.lngCoarse - b)).toBeLessThanOrEqual(GRID_GRADOS / 2 + EPS);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("el identificador de celda solo lleva 2 decimales y coincide con el centro (no filtra dígitos)", () => {
    fc.assert(
      fc.property(lat, lng, (a, b) => {
        const r = coarsearGeo(a, b);
        expect(r.geoCoarse).toMatch(/^-?\d+\.\d{2},-?\d+\.\d{2}$/);
        expect(r.geoCoarse).toBe(`${r.latCoarse.toFixed(2)},${r.lngCoarse.toFixed(2)}`);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("es determinista y puntos de la misma celda comparten identificador", () => {
    fc.assert(
      fc.property(lat, lng, fc.double({ min: -0.0049, max: 0.0049, noNaN: true }), (a, b, delta) => {
        const r = coarsearGeo(a, b);
        expect(coarsearGeo(a, b)).toEqual(r);
        // Un punto desplazado dentro de la misma celda (centro ± <media celda) cae en esa celda.
        const vecino = coarsearGeo(r.latCoarse + delta, r.lngCoarse + delta);
        expect(vecino.geoCoarse).toBe(r.geoCoarse);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});

describe("detectarCosecha — propiedades", () => {
  const ahora = new Date("2026-06-01T12:00:00Z");
  const fechas = fc.array(
    fc.date({ min: new Date("2026-05-01T00:00:00Z"), max: new Date("2026-06-02T00:00:00Z"), noInvalidDate: true }),
    { maxLength: 40 },
  );

  it("el conteo nunca excede el total y congelar <=> conteo >= umbral", () => {
    fc.assert(
      fc.property(fechas, fc.integer({ min: 1, max: 600 }), fc.integer({ min: 1, max: 20 }), (rev, ventana, umbral) => {
        const r = detectarCosecha(rev, ahora, ventana, umbral);
        expect(r.conteoEnVentana).toBeGreaterThanOrEqual(0);
        expect(r.conteoEnVentana).toBeLessThanOrEqual(rev.length);
        expect(r.congelar).toBe(r.conteoEnVentana >= umbral);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("solo cuentan las revelaciones dentro de la ventana: una más vieja no cambia el conteo, una reciente suma 1", () => {
    fc.assert(
      fc.property(fechas, fc.integer({ min: 1, max: 600 }), (rev, ventana) => {
        const base = detectarCosecha(rev, ahora, ventana, 1).conteoEnVentana;
        const limiteMs = ahora.getTime() - ventana * 60_000;
        const vieja = new Date(limiteMs - 1);
        const enElBorde = new Date(limiteMs);
        expect(detectarCosecha([...rev, vieja], ahora, ventana, 1).conteoEnVentana).toBe(base);
        expect(detectarCosecha([...rev, enElBorde], ahora, ventana, 1).conteoEnVentana).toBe(base + 1);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("ensanchar la ventana nunca reduce el conteo (monótono)", () => {
    fc.assert(
      fc.property(fechas, fc.integer({ min: 1, max: 300 }), fc.integer({ min: 0, max: 300 }), (rev, ventana, extra) => {
        const chica = detectarCosecha(rev, ahora, ventana, 1);
        const grande = detectarCosecha(rev, ahora, ventana + extra, 1);
        expect(grande.conteoEnVentana).toBeGreaterThanOrEqual(chica.conteoEnVentana);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
