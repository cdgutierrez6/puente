import { describe, expect, it } from "vitest";
import { construirMatriz, GRUPO_SIN_PADRE } from "../cobertura";
import { medirJson, medirNivel2 } from "../tamanos";
import { UMBRAL_SHARD_N2 } from "../fuentes";
import type { FilaSelect, MunicipioDane, PaisGeonames, UnidadAdminGeonames } from "../tipos";

const u = (codigo: string, nombre: string, id: string): UnidadAdminGeonames => ({ codigo, nombre, geonameId: id });
const pais = (iso2: string, nombre: string): PaisGeonames => ({ iso2, nombre, geonameId: iso2 });
const dane = (codDepto: string, codMpio: string, nombre: string): MunicipioDane => ({
  codDepto, departamento: `D${codDepto}`, codMpio, nombre, lat: 1, lng: -70,
});

describe("medirJson", () => {
  it("mide bytes UTF-8 reales (la tilde pesa 2) y gzip menor que crudo en datos repetitivos", () => {
    const filas: FilaSelect[] = Array.from({ length: 200 }, (_, i) => [String(i), "Medellín"]);
    const t = medirJson(filas);
    expect(t.crudoBytes).toBe(Buffer.byteLength(JSON.stringify(filas), "utf8"));
    expect(t.gzipBytes).toBeLessThan(t.crudoBytes);
    expect(medirJson([["1", "í"]]).crudoBytes).toBe(Buffer.byteLength('[["1","í"]]', "utf8"));
  });
});

describe("medirNivel2", () => {
  it("un archivo hasta el umbral; shard por ADM1 por encima, con mayor shard medido", () => {
    const chico = new Map<string, FilaSelect[]>([["A", [["1", "x"]]]]);
    expect(medirNivel2(chico).estrategia).toBe("un-archivo");

    const grande = new Map<string, FilaSelect[]>([
      ["A", Array.from({ length: UMBRAL_SHARD_N2 }, (_, i) => [String(i), "nombre"] as FilaSelect)],
      ["B", [["x", "y"]]],
    ]);
    const t = medirNivel2(grande);
    expect(t.estrategia).toBe("shard-por-adm1");
    expect(t.archivos).toBe(2);
    expect(t.mayorShard.crudoBytes).toBeLessThan(t.crudoBytes);
  });
});

describe("construirMatriz", () => {
  const base = {
    paises: [pais("AA", "Alfa"), pais("BB", "Beta"), pais("CC", "Gamma"), pais("CO", "Colombia")],
    admin1: [u("AA.01", "R1", "11"), u("BB.01", "R1", "21"), u("CO.34", "Valle", "31")],
    admin2: [u("AA.01.001", "M1", "12"), u("AA.09.001", "Huérfano", "13"), u("CO.34.001", "Cali-GN", "32")],
  };

  it("clasifica por niveles disponibles y cuenta ADM2 sin padre sin esconderlos", () => {
    const m = construirMatriz(base);
    const por = Object.fromEntries(m.map((f) => [f.iso2, f]));
    expect(por.CC.nivelSugerido).toBe("solo-pais");
    expect(por.CC.tamanoN1).toBeNull();
    expect(por.BB.nivelSugerido).toBe("pais-region");
    expect(por.AA.n2SinPadre).toBe(1);
    // 1 de 2 sin padre (50 % < 95 %): no se sugiere el tercer select.
    expect(por.AA.nivelSugerido).toBe("pais-region");
  });

  it("los huérfanos se miden en un grupo propio en vez de perderse del tamaño", () => {
    const aa = construirMatriz(base).find((f) => f.iso2 === "AA")!;
    expect(GRUPO_SIN_PADRE).toBe("_sin-padre");
    expect(aa.n2).toBe(2);
    expect(aa.tamanoN2!.crudoBytes).toBe(medirJson([["12", "M1"], ["13", "Huérfano"]]).crudoBytes);
  });

  it("Colombia sale de DANE (fuente, licencia y atribución por fila) y GeoNames queda de contraste", () => {
    const m = construirMatriz({
      ...base,
      municipiosDane: [dane("76", "76001", "CALI"), dane("76", "76109", "BUENAVENTURA"), dane("05", "05001", "MEDELLÍN")],
    });
    const co = m.find((f) => f.iso2 === "CO")!;
    expect(co.fuente).toBe("dane-divipola");
    expect(co.licencia).toBe("CC-BY-SA-4.0");
    expect(co.atribucion).toMatch(/DANE/);
    expect([co.n1, co.n2]).toEqual([2, 3]);
    expect(co.contrasteGeonames).toEqual({ n1: 1, n2: 1 });
  });

  it("sin datos DANE, Colombia cae a GeoNames y la fila lo declara", () => {
    const co = construirMatriz(base).find((f) => f.iso2 === "CO")!;
    expect(co.fuente).toBe("geonames");
    expect(co.contrasteGeonames).toBeUndefined();
  });

  it("TODA fila lleva licencia y atribución no vacías (criterio de aceptación 2)", () => {
    for (const f of construirMatriz(base)) {
      expect(f.licencia).not.toBe("");
      expect(f.atribucion).not.toBe("");
    }
  });
});
