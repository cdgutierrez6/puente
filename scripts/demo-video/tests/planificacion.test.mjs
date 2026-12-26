import { describe, expect, it } from "vitest";
import { LIENZO, MAX_RALENTIZACION, NARRACION, PLAN } from "../lib/config.mjs";
import { planificarEscenas, problemasDePlan } from "../lib/planificacion.mjs";

const app = (duracionVoz, duracionGrabacion) => ({ tipo: "movil", duracionVoz, duracionGrabacion });
const colchon = NARRACION.inicio + NARRACION.cola;

describe("planificarEscenas", () => {
  it("la escena dura al menos la narración más el colchón, alineada al fotograma", () => {
    const [p] = planificarEscenas([app(5, 4)]);
    expect(p.duracion).toBeGreaterThanOrEqual(5 + colchon);
    expect(Math.abs(p.duracion * LIENZO.fps - Math.round(p.duracion * LIENZO.fps))).toBeLessThan(1e-6);
  });

  it("solo ralentiza (nunca acelera) y no pasa del máximo", () => {
    const [lenta, igual, larga] = planificarEscenas([app(10, 9.8), app(3, 8), app(20, 5)]);
    expect(lenta.factor).toBeGreaterThanOrEqual(1);
    expect(lenta.factor).toBeLessThanOrEqual(MAX_RALENTIZACION);
    expect(igual.factor).toBe(1);
    expect(larga.factor).toBe(MAX_RALENTIZACION);
  });

  it("calcula el tramo congelado = lo que sobra tras ralentizar", () => {
    const [p] = planificarEscenas([app(20, 10)]);
    expect(p.congelado).toBeCloseTo(p.duracion - 10 * MAX_RALENTIZACION, 6);
  });

  it("encadena los inicios", () => {
    const [a, b] = planificarEscenas([app(5, 5), app(6, 6)]);
    expect(b.inicio).toBeCloseTo(a.duracion, 6);
  });
});

describe("problemasDePlan", () => {
  const revisar = (escenas) => problemasDePlan("cX-prueba", escenas, planificarEscenas(escenas));

  it("pantalla de app congelada más del límite es error y nombra capítulo y escena", () => {
    const [{ mensaje }] = revisar([app(5, 5), app(20, 10)]);
    expect(mensaje).toContain("cX-prueba");
    expect(mensaje).toContain("escena 2");
    expect(mensaje).toContain("congelada");
  });

  it("una grabación que cubre la voz no es error (el límite exacto se prueba abajo)", () => {
    expect(revisar([app(20, 20.4)])).toEqual([]);
  });

  it("sin grabación todavía no se juzga la app (solo diapositivas)", () => {
    expect(revisar([{ tipo: "movil", duracionVoz: 60 }])).toEqual([]);
  });

  it("diapositiva: hasta 15 s vale; más, error", () => {
    expect(revisar([{ tipo: "diapositiva", duracionVoz: PLAN.maxDiapositivaS - colchon - 0.1 }])).toEqual([]);
    const [{ mensaje: m }] = revisar([{ tipo: "diapositiva", duracionVoz: 16 }]);
    expect(m).toContain("diapositiva estática");
    expect(m).toContain("escena 1");
  });
});

describe("límites exactos (mutación: < vs <=, umbral movido)", () => {
  const revisar = (escenas) => problemasDePlan("cX-limite", escenas, planificarEscenas(escenas));
  const un_cuadro = 1 / LIENZO.fps;

  /** Grabación tal que, tras ralentizar al máximo, quedan EXACTAMENTE `congelado` s congelados. */
  const grabacionConCongelado = (duracionVoz, congelado) => {
    const [p] = planificarEscenas([{ tipo: "movil", duracionVoz }]);
    return (p.duracion - congelado) / MAX_RALENTIZACION;
  };

  it("congelado = maxCongeladoAppS pasa; un fotograma más, falla", () => {
    const voz = 20;
    const enLimite = grabacionConCongelado(voz, PLAN.maxCongeladoAppS) + 1e-6; // +epsilon: evita el ruido de coma flotante
    const [pl] = planificarEscenas([app(voz, enLimite)]);
    expect(pl.congelado).toBeCloseTo(PLAN.maxCongeladoAppS, 4);
    expect(revisar([app(voz, enLimite)])).toEqual([]);

    const pasado = grabacionConCongelado(voz, PLAN.maxCongeladoAppS + un_cuadro);
    const [pp] = planificarEscenas([app(voz, pasado)]);
    expect(pp.congelado).toBeGreaterThan(PLAN.maxCongeladoAppS);
    const problemas = revisar([app(voz, pasado)]);
    expect(problemas).toHaveLength(1);
    expect(problemas[0].tipo).toBe("congelado");
  });

  it("diapositiva de exactamente maxDiapositivaS pasa; un fotograma más, falla", () => {
    // 14,59 s de voz + 0,4 de colchón = 14,99 s -> se alinea al fotograma a 15,000 s.
    const justa = { tipo: "diapositiva", duracionVoz: PLAN.maxDiapositivaS - colchon - 0.01 };
    expect(planificarEscenas([justa])[0].duracion).toBe(PLAN.maxDiapositivaS);
    expect(revisar([justa])).toEqual([]);

    const pasada = { tipo: "diapositiva", duracionVoz: PLAN.maxDiapositivaS - colchon + un_cuadro };
    expect(planificarEscenas([pasada])[0].duracion).toBeGreaterThan(PLAN.maxDiapositivaS);
    expect(revisar([pasada]).map((p) => p.tipo)).toEqual(["diapositiva"]);
  });

  it("los problemas llevan tipo (los llamadores filtran por tipo, no por el texto del mensaje)", () => {
    const [d] = revisar([{ tipo: "diapositiva", duracionVoz: 30 }]);
    expect(d.tipo).toBe("diapositiva");
    expect(typeof d.mensaje).toBe("string");
  });
});
