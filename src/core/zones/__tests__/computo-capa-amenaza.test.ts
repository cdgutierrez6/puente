import { describe, it, expect } from "vitest";
import { capasDeZona, usaAmenazaDeZonaBase, CAPA_NEUTRA, type BaseEstructural } from "../computo";
import { calcularIndiceZona } from "../indice";
import { PESOS_POR_FASE } from "../contract";
import { TIPOS_INCIDENTE } from "../../domain/enums";

/** Base cuya `amenaza` explota si alguien la lee: prueba que no se toca fuera de SISMO. */
const baseQueExplotaAlLeerAmenaza = (ipm: number): BaseEstructural => ({
  ipm,
  get amenaza(): number {
    throw new Error("Se leyó ZonaBase.amenaza (sísmica) en un incidente no sísmico");
  },
});

const NO_SISMICOS = TIPOS_INCIDENTE.filter((t) => t !== "SISMO");
const FASES = ["AGUDA", "RECUPERACION"] as const;

describe("capa de amenaza por tipo de incidente (T10.1)", () => {
  it("hay al menos un tipo no sísmico que probar", () => {
    expect(NO_SISMICOS.length).toBeGreaterThan(0);
  });

  it.each(NO_SISMICOS)("%s: no lee ZonaBase.amenaza y excluye la capa de capasConocidas", (tipo) => {
    const { capas, conocidas } = capasDeZona(tipo, baseQueExplotaAlLeerAmenaza(0.2), 0.7);
    expect(conocidas).toEqual(["impactoEvento", "ipm"]);
    expect(conocidas).not.toContain("amenaza");
    expect(capas.ipm).toBe(0.2);
    expect(capas.impactoEvento).toBe(0.7);
  });

  it("SISMO usa la amenaza real y las 3 capas conocidas de siempre", () => {
    const { capas, conocidas } = capasDeZona("SISMO", { ipm: 0.2, amenaza: 0.75 }, 0.4);
    expect(conocidas).toEqual(["impactoEvento", "ipm", "amenaza"]);
    expect(capas).toEqual({ ipm: 0.2, amenaza: 0.75, exposicion: 0, impactoEvento: 0.4 });
  });

  it("SISMO sin datos de base imputa NEUTRO (comportamiento previo intacto)", () => {
    const { capas } = capasDeZona("SISMO", undefined, 0.4);
    expect(capas.ipm).toBe(CAPA_NEUTRA);
    expect(capas.amenaza).toBe(CAPA_NEUTRA);
  });

  it("solo SISMO usa la amenaza de ZonaBase", () => {
    expect(TIPOS_INCIDENTE.filter(usaAmenazaDeZonaBase)).toEqual(["SISMO"]);
  });

  describe.each(FASES)("fase %s", (fase) => {
    it.each(NO_SISMICOS)("%s: los pesos efectivos suman 1 (±1e-9) y amenaza pesa 0", (tipo) => {
      const { capas, conocidas } = capasDeZona(tipo, { ipm: 0.3 }, 0.5);
      const res = calcularIndiceZona(
        { codMpio: "00000", fase, capas, capasConocidas: conocidas, soporteMuestral: 10 },
        5,
      );
      const suma = Object.values(res.pesos).reduce((a, b) => a + b, 0);
      expect(Math.abs(suma - 1)).toBeLessThan(1e-9);
      expect(res.pesos.amenaza).toBe(0);
      // Renormalización proporcional: impacto/ipm conservan su proporción original.
      const p = PESOS_POR_FASE[fase];
      expect(res.pesos.impactoEvento / res.pesos.ipm).toBeCloseTo(p.impactoEvento / p.ipm, 9);
    });

    it("SISMO: los pesos efectivos siguen sumando 1 con amenaza incluida", () => {
      const { capas, conocidas } = capasDeZona("SISMO", { ipm: 0.3, amenaza: 0.6 }, 0.5);
      const res = calcularIndiceZona(
        { codMpio: "00000", fase, capas, capasConocidas: conocidas, soporteMuestral: 10 },
        5,
      );
      const suma = Object.values(res.pesos).reduce((a, b) => a + b, 0);
      expect(Math.abs(suma - 1)).toBeLessThan(1e-9);
      expect(res.pesos.amenaza).toBeGreaterThan(0);
    });
  });

  it("el índice de un incidente no sísmico no cambia con la amenaza sísmica de la zona", () => {
    const run = (amenaza: number) => {
      const { capas, conocidas } = capasDeZona("INUNDACION", { ipm: 0.3, amenaza }, 0.5);
      return calcularIndiceZona(
        { codMpio: "00000", fase: "AGUDA", capas, capasConocidas: conocidas, soporteMuestral: 10 },
        5,
      ).indice;
    };
    expect(run(0.1)).toBe(run(0.9));
  });
});
