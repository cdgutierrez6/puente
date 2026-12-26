import { describe, expect, it } from "vitest";
import { elegirAnclaPopup } from "../ancla-popup";

const LIENZO = { ancho: 800, alto: 600 };
const CENTRO = { x: 400, y: 300 };
const DETALLE = { ancho: 180, alto: 130 };
const elegir = (marcador: { x: number; y: number }, vecinos: { x: number; y: number }[], lienzo = LIENZO) =>
  elegirAnclaPopup(marcador, vecinos, lienzo, DETALLE, 28);

describe("elegirAnclaPopup", () => {
  it("sin vecinos abre hacia arriba", () => {
    expect(elegir(CENTRO, [])).toBe("bottom");
  });

  it("con un vecino encima abre hacia abajo para no taparlo", () => {
    expect(elegir(CENTRO, [{ x: 400, y: 220 }])).toBe("top");
  });

  it("junto al borde superior no abre hacia arriba", () => {
    expect(elegir({ x: 400, y: 40 }, [])).toBe("top");
  });

  it("si nada cabe, devuelve un ancla igualmente", () => {
    expect(elegir({ x: 10, y: 10 }, [], { ancho: 100, alto: 100 })).toBe("bottom");
  });
});
