import { describe, expect, it } from "vitest";
import { ALFABETO_PLUS_CODE, codificarPlusCode } from "@/lib/pluscode";

/** Decodifica el centro de la celda: solo para comprobar que el punto original cae dentro. */
function celdaDe(codigo: string) {
  const limpio = codigo.replace("+", "");
  let lat = 0;
  let lng = 0;
  let paso = 20;
  for (let i = 0; i < limpio.length; i += 2) {
    lat += ALFABETO_PLUS_CODE.indexOf(limpio[i]) * paso;
    lng += ALFABETO_PLUS_CODE.indexOf(limpio[i + 1]) * paso;
    paso /= 20;
  }
  const lado = paso * 20; // tamaño de la última celda
  return { latMin: lat - 90, lngMin: lng - 180, lado };
}

describe("codificarPlusCode", () => {
  it("coincide con los vectores de la especificación", () => {
    expect(codificarPlusCode(47.36559, 8.524997)).toBe("8FVC9G8F+6X");
    expect(codificarPlusCode(0, 0)).toBe("6FG22222+22");
    expect(codificarPlusCode(-90, -180)).toBe("22222222+22");
  });

  it("siempre tiene 10 dígitos y el '+' en la posición 9", () => {
    for (const [lat, lng] of [[4.711, -74.0721], [6.2442, -75.5812], [-33.45, -70.66], [90, 180], [-90, 179.99999]]) {
      const codigo = codificarPlusCode(lat, lng);
      expect(codigo).toMatch(/^[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{2}$/);
    }
  });

  it("el punto original cae dentro de la celda del código (puntos de Colombia)", () => {
    for (const [lat, lng] of [[4.711, -74.0721], [6.2442, -75.5812], [4.8133, -75.6961], [1.2136, -77.2811]]) {
      const { latMin, lngMin, lado } = celdaDe(codificarPlusCode(lat, lng));
      expect(lat).toBeGreaterThanOrEqual(latMin - 1e-9);
      expect(lat).toBeLessThan(latMin + lado + 1e-9);
      expect(lng).toBeGreaterThanOrEqual(lngMin - 1e-9);
      expect(lng).toBeLessThan(lngMin + lado + 1e-9);
    }
  });

  it("normaliza la longitud y recorta la latitud", () => {
    expect(codificarPlusCode(4.711, -74.0721 + 360)).toBe(codificarPlusCode(4.711, -74.0721));
    expect(codificarPlusCode(120, 0)).toBe(codificarPlusCode(90, 0));
    expect(codificarPlusCode(0, 180)).toBe(codificarPlusCode(0, -180));
  });

  it("rechaza valores no finitos en vez de inventar un código", () => {
    expect(() => codificarPlusCode(Number.NaN, 0)).toThrow(RangeError);
    expect(() => codificarPlusCode(0, Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});
