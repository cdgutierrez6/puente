import { describe, expect, it } from "vitest";
import { anchoMaximoDetalle, elegirAnclaPopup } from "../ancla-popup";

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

describe("cerca de una esquina de un mapa angosto", () => {
  it("abre en diagonal un detalle alto que ninguno de los cuatro lados deja entero", () => {
    // Medido a 320x568: mapa de 286x367, detalle de 172x169 y marcador arriba a la izquierda.
    expect(elegirAnclaPopup({ x: 84, y: 70 }, [], { ancho: 286, alto: 367 }, { ancho: 172, alto: 169 }, 28)).toBe("top-left");
  });
});

describe("anchoMaximoDetalle", () => {
  it("en un mapa ancho no recorta", () => {
    expect(anchoMaximoDetalle(800, 28, 280)).toBe(280);
  });

  it("en celular, con ese ancho el detalle cabe esté donde esté el marcador", () => {
    const lienzo = { ancho: 286, alto: 368 };
    const ancho = anchoMaximoDetalle(lienzo.ancho, 28, 280);
    for (let x = 0; x <= lienzo.ancho; x++) {
      const ancla = elegirAnclaPopup({ x, y: 184 }, [], lienzo, { ancho, alto: 130 }, 28);
      const lados: Partial<Record<typeof ancla, number>> = { bottom: x - ancho / 2, top: x - ancho / 2, left: x + 28, right: x - ancho - 28 };
      const izquierda = lados[ancla]!;
      expect(izquierda, `marcador en x=${x}`).toBeGreaterThanOrEqual(0);
      expect(izquierda + ancho, `marcador en x=${x}`).toBeLessThanOrEqual(lienzo.ancho);
    }
  });
});
