import { describe, expect, it } from "vitest";
import { alturaDeCamara, expresionPaneo, filtroCamara, recorteDeCamara } from "../lib/camara.mjs";
import { CAMARA, FRANJA_AVISO, LIENZO } from "../lib/config.mjs";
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

describe("acercamiento (camara)", () => {
  const d = disposicion("movil", { camara: true });
  const r = recorteDeCamara();

  it("la app es la protagonista: más de la mitad del ancho, casi todo el alto y sin pisar el texto", () => {
    expect(d.tel.w / LIENZO.ancho).toBeGreaterThan(0.55);
    expect(d.tel.h / LIENZO.alto).toBeGreaterThan(0.9);
    expect(d.tel.y + d.tel.h).toBeLessThanOrEqual(LIENZO.alto);
    expect(seSolapan(d.panel, d.marco)).toBe(false);
    expect(seSolapan(d.franjaAviso, d.marco)).toBe(false);
  });

  it("un texto de 16 px de la app mide al menos 9 px al ver el video a 390 px de ancho", () => {
    expect(((16 * d.tel.w) / CAMARA.anchoCss) * (390 / LIENZO.ancho)).toBeGreaterThanOrEqual(9);
  });

  it("el recorte conserva la proporción de la zona, cabe en el video y no se amplía más del 5 %", () => {
    expect(r.w / r.h).toBeCloseTo(d.tel.w / d.tel.h, 2);
    expect(r.x + r.w).toBeLessThanOrEqual(390 * CAMARA.escala);
    expect(d.tel.w / r.w).toBeLessThanOrEqual(1.05);
  });

  it("centra el foco, alinea arriba lo que no cabe y no se sale de la pantalla", () => {
    const altoCss = r.h / CAMARA.escala;
    expect(alturaDeCamara({ y: 400, alto: 44 })).toBe(Math.round((422 - altoCss / 2) * CAMARA.escala));
    expect(alturaDeCamara({ y: 300, alto: 700 })).toBe((300 - 14) * CAMARA.escala);
    expect(alturaDeCamara({ y: 0, alto: 40 })).toBe(0);
    expect(alturaDeCamara({ y: 830, alto: 10 })).toBe(r.altoVideo - r.h);
  });

  it("la expresión parte del primer foco y llega exactamente a cada uno de los siguientes", () => {
    const focos = [{ t: 0, y: 0, alto: 40 }, { t: 2, y: 400, alto: 44 }, { t: 5, y: 100, alto: 44 }];
    // Mismo álgebra que evalúa ffmpeg.
    const clip = (v, a, b) => Math.min(b, Math.max(a, v));
    const en = new Function("t", "clip", `return ${expresionPaneo(focos)}`);
    for (const [t, i] of [[0, 0], [1.9, 0], [3, 1], [6, 2]]) expect(en(t, clip)).toBeCloseTo(alturaDeCamara(focos[i]), 6);
    expect(expresionPaneo([])).toBe("0");
    expect(filtroCamara(focos)).toContain(`crop=w=${r.w}:h=${r.h}`);
  });
});
