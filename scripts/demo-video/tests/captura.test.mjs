import { describe, expect, it } from "vitest";
import { comprobarTamanoVideo, tamanoVideoEsperado, viewportEscritorio } from "../lib/captura.mjs";
import { CAPTURA, ESCRITORIO, MOVIL } from "../lib/config.mjs";

describe("tamaño del cuadro grabado", () => {
  it("el esperado es el viewport CSS por la escala de captura", () => {
    expect(tamanoVideoEsperado({ ancho: MOVIL.ancho, alto: MOVIL.alto })).toEqual({ ancho: MOVIL.ancho * CAPTURA.escala, alto: MOVIL.alto * CAPTURA.escala });
  });

  it("coincide: no lanza", () => {
    expect(() => comprobarTamanoVideo({ ancho: 780, alto: 1688 }, { ancho: 780, alto: 1688 }, "escena 1")).not.toThrow();
  });

  it("video a 1x (el fallo que costó medir): lanza con lo medido y lo esperado", () => {
    expect(() => comprobarTamanoVideo({ ancho: 390, alto: 844 }, { ancho: 780, alto: 1688 }, "escena 2")).toThrow(/escena 2.*390x844.*780x1688/);
  });

  it("un solo lado distinto también falla", () => {
    expect(() => comprobarTamanoVideo({ ancho: 780, alto: 844 }, { ancho: 780, alto: 1688 }, "x")).toThrow();
  });

  describe("viewportEscritorio (zoom opcional)", () => {
    it("sin zoom o zoom 1 devuelve ESCRITORIO (compatibilidad con los capítulos existentes)", () => {
      expect(viewportEscritorio()).toEqual({ ancho: ESCRITORIO.ancho, alto: ESCRITORIO.alto });
      expect(viewportEscritorio(1)).toEqual({ ancho: ESCRITORIO.ancho, alto: ESCRITORIO.alto });
    });

    it("con zoom reduce el viewport, mantiene 16:9 y medidas pares", () => {
      const v = viewportEscritorio(1.25);
      expect(v.ancho).toBeLessThan(ESCRITORIO.ancho);
      expect(v.ancho % 2).toBe(0);
      expect(v.alto % 2).toBe(0);
      expect(v.ancho / v.alto).toBeCloseTo(16 / 9, 2);
    });

    it("fuera de rango lanza", () => {
      expect(() => viewportEscritorio(0.9)).toThrow(/fuera de rango/);
      expect(() => viewportEscritorio(2)).toThrow(/fuera de rango/);
      expect(() => viewportEscritorio(NaN)).toThrow();
    });
  });
});
