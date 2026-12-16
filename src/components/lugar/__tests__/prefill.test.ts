import { describe, it, expect } from "vitest";
import { DISTANCIA_MAXIMA_PREFILL_KM, distanciaKm, sugerirLugar } from "../prefill";
import type { OpcionLugar } from "../tipos";

const BOGOTA = { lat: 4.711, lng: -74.0721 };
const MEDELLIN = { lat: 6.2442, lng: -75.5812 };

const lugares: OpcionLugar[] = [
  { codigo: "11001", nombre: "Bogotá, D.C.", centro: BOGOTA },
  { codigo: "05001", nombre: "Medellín", centro: MEDELLIN },
  { codigo: "99999", nombre: "Sin centro" },
];

describe("distanciaKm", () => {
  it("Bogotá–Medellín está a ~240 km y la distancia a sí mismo es 0", () => {
    expect(distanciaKm(BOGOTA, MEDELLIN)).toBeGreaterThan(235);
    expect(distanciaKm(BOGOTA, MEDELLIN)).toBeLessThan(245);
    expect(distanciaKm(BOGOTA, BOGOTA)).toBe(0);
  });
});

describe("sugerirLugar (prefill local)", () => {
  it("sugiere el lugar cuyo centro está más cerca", () => {
    const cerca = { lat: 4.7, lng: -74.05, radioM: 30 };
    expect(sugerirLugar(cerca, lugares)?.codigo).toBe("11001");
    expect(sugerirLugar({ lat: 6.25, lng: -75.57, radioM: 100 }, lugares)?.codigo).toBe("05001");
  });
  it("no sugiere si el centro más cercano queda más allá del máximo", () => {
    const lejos = { lat: 10.0, lng: -73.0, radioM: 20 };
    expect(sugerirLugar(lejos, lugares)).toBeNull();
    expect(DISTANCIA_MAXIMA_PREFILL_KM).toBeGreaterThan(0);
  });
  it("con precisión insuficiente no sugiere nada (misma regla que el resto de la app)", () => {
    expect(sugerirLugar({ ...BOGOTA, radioM: 5000 }, lugares)).toBeNull();
    expect(sugerirLugar({ ...BOGOTA, radioM: null }, lugares)).toBeNull();
    expect(sugerirLugar({ ...BOGOTA, radioM: undefined }, lugares)).toBeNull();
  });
  it("precisión aproximada (<=500 m) sí sirve: solo se pregunta, no se elige", () => {
    expect(sugerirLugar({ ...BOGOTA, radioM: 400 }, lugares)?.codigo).toBe("11001");
  });
  it("coordenadas inválidas o sin centros → null", () => {
    expect(sugerirLugar({ lat: NaN, lng: 0, radioM: 10 }, lugares)).toBeNull();
    expect(sugerirLugar({ lat: 95, lng: 0, radioM: 10 }, lugares)).toBeNull();
    expect(sugerirLugar({ ...BOGOTA, radioM: 10 }, [{ codigo: "x", nombre: "X" }])).toBeNull();
    expect(sugerirLugar({ ...BOGOTA, radioM: 10 }, [])).toBeNull();
  });
  it("ignora centros inválidos sin romper", () => {
    const raros: OpcionLugar[] = [{ codigo: "x", nombre: "X", centro: { lat: 999, lng: 0 } }, ...lugares];
    expect(sugerirLugar({ ...BOGOTA, radioM: 10 }, raros)?.codigo).toBe("11001");
  });
});
