import { describe, expect, it } from "vitest";
import { FRANJA_AVISO, LIENZO, PLAN } from "../lib/config.mjs";
import { comprobarLimite, entradasDePlan, filtroEscena } from "../lib/compositor.mjs";
import { disposicion } from "../lib/disposicion.mjs";

const plan = { duracion: 10, factor: 1.05 };

describe("filtroEscena", () => {
  it("móvil: coloca la grabación en la posición de disposicion() y dibuja marco y franja de aviso", () => {
    const d = disposicion("movil");
    const f = filtroEscena("movil", plan, 9);
    expect(f).toContain(`overlay=${d.tel.x}:${d.tel.y}`);
    expect(f).toContain(`scale=${d.tel.w}:${d.tel.h}`);
    expect(f).toContain(`drawbox=x=${d.marco.x}:y=${d.marco.y}:w=${d.marco.w}:h=${d.marco.h}`);
    expect(f).toContain(`drawbox=x=0:y=0:w=iw:h=${FRANJA_AVISO.alto}`);
    expect(f).toContain("ass=escena.ass");
  });

  it("ralentiza con el factor del plan y congela lo que sobra (relleno >= lo congelado + 1 s de margen)", () => {
    const f = filtroEscena("escritorio", plan, 8);
    expect(f).toContain("setpts=1.05000*PTS");
    expect(f).toContain(`stop_duration=${(10 - 8 * 1.05 + 1).toFixed(3)}`);
    expect(f).toContain("trim=duration=10.000");
  });

  it("diapositiva: zoom lento hasta PLAN.zoomDiapositiva sobre todo el lienzo, sin marco", () => {
    const f = filtroEscena("diapositiva", { duracion: 10, factor: 1 }, 4.8);
    expect(f).toContain(`1+${PLAN.zoomDiapositiva - 1}*on/`);
    expect(f).toContain(`s=${LIENZO.ancho}x${LIENZO.alto}`);
    expect(f).toContain("overlay=0:0");
    expect(f).not.toContain("color=0x1b2a44"); // sin marco de color
  });
});

describe("compositor: piezas puras", () => {
  it("entradasDePlan toma el tipo, la voz y la grabación útil de cada escena", () => {
    const e = entradasDePlan([{ escena: { tipo: "movil" }, voz: { duracion: 5 }, grabacion: { duracionUtil: 4 } }]);
    expect(e).toEqual([{ tipo: "movil", duracionVoz: 5, duracionGrabacion: 4 }]);
  });

  it("comprobarLimite: el límite exacto pasa, un segundo más falla", () => {
    expect(() => comprobarLimite(180)).not.toThrow();
    expect(() => comprobarLimite(181)).toThrow(/máximo es 180/);
  });
});
