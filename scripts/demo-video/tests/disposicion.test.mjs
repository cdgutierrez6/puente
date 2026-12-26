import { describe, expect, it } from "vitest";
import { FRANJA_AVISO, LIENZO } from "../lib/config.mjs";
import { disposicion, seSolapan } from "../lib/disposicion.mjs";

describe("disposición del lienzo", () => {
  const movil = disposicion("movil");

  it("el teléfono mide al menos 1000 px de alto y cabe en el lienzo", () => {
    expect(movil.tel.h).toBeGreaterThanOrEqual(1000);
    expect(movil.tel.y + movil.tel.h).toBeLessThanOrEqual(LIENZO.alto);
    expect(movil.tel.x + movil.tel.w).toBeLessThanOrEqual(LIENZO.ancho);
  });

  it("conserva la proporción 390x844 y medidas pares (H.264)", () => {
    expect(movil.tel.w / movil.tel.h).toBeCloseTo(390 / 844, 2);
    expect(movil.tel.w % 2).toBe(0);
  });

  it("rótulo, teléfono (con marco) y panel de texto son zonas disjuntas", () => {
    expect(seSolapan(movil.franjaAviso, movil.marco)).toBe(false);
    expect(seSolapan(movil.panel, movil.marco)).toBe(false);
    expect(seSolapan(movil.franjaAviso, movil.panel)).toBe(false);
  });

  it("la página de escritorio queda bajo la franja del rótulo", () => {
    const e = disposicion("escritorio");
    expect(seSolapan(e.franjaAviso, e.marco)).toBe(false);
    expect(e.tel.y).toBeGreaterThanOrEqual(FRANJA_AVISO.alto);
  });

  it("la diapositiva ocupa todo el lienzo y no lleva marco", () => {
    const d = disposicion("diapositiva");
    expect(d.tel).toEqual({ x: 0, y: 0, w: LIENZO.ancho, h: LIENZO.alto });
    expect(d.marco).toBeNull();
  });
});
