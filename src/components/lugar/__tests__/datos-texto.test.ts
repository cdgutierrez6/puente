import { describe, it, expect } from "vitest";
import { encontrarJerga, PROMESAS_PROHIBIDAS } from "@/content/glosario";
import {
  archivoPaisValido,
  opcionesDeShard,
  opcionesDepartamentos,
  opcionesMunicipios,
  shardValido,
  urlArchivoPais,
  urlShardAdm1,
} from "../datos";
import { anuncioLista, TEXTO_LUGAR, textoSugerencia } from "../texto";

const completo = {
  formato: 1,
  version: "2026-12-15",
  pais: "CO",
  particionado: false,
  adm1: [
    { codigo: "05", nombre: "Antioquia", total: 2 },
    { codigo: "11", nombre: "Bogotá, D.C.", total: 1 },
  ],
  grupos: { "05": [["05001", "Medellín"], ["05002", "Abejorral"]], "11": [["11001", "Bogotá, D.C."]] },
};

describe("datos de /api/geo → opciones", () => {
  it("las URLs son relativas al mismo origen y codifican el segmento", () => {
    expect(urlArchivoPais("CO")).toBe("/api/geo/CO");
    expect(urlShardAdm1("BR", "SP")).toBe("/api/geo/BR/SP");
    expect(urlShardAdm1("CO", "../x")).toBe("/api/geo/CO/..%2Fx");
    expect(urlArchivoPais("CO")).not.toMatch(/^https?:/);
  });
  it("departamentos y municipios de un país completo", () => {
    const a = archivoPaisValido(completo)!;
    expect(opcionesDepartamentos(a).map((o) => o.nombre)).toEqual(["Antioquia", "Bogotá, D.C."]);
    expect(opcionesMunicipios(a, "05", "Antioquia")).toEqual([
      { codigo: "05001", nombre: "Medellín", detalle: "Antioquia" },
      { codigo: "05002", nombre: "Abejorral", detalle: "Antioquia" },
    ]);
    expect(opcionesMunicipios(a, "99")).toEqual([]);
  });
  it("país particionado: no hay municipios en el archivo del país; vienen en el shard", () => {
    const a = archivoPaisValido({ ...completo, particionado: true, grupos: undefined })!;
    expect(opcionesMunicipios(a, "05")).toEqual([]);
    const s = shardValido({ formato: 1, version: "v", pais: "BR", adm1: "SP", filas: [["1", "São Paulo"]] })!;
    expect(opcionesDeShard(s, "São Paulo")[0].nombre).toBe("São Paulo");
  });
  it("descarta formas inesperadas sin lanzar", () => {
    expect(archivoPaisValido(null)).toBeNull();
    expect(archivoPaisValido({ adm1: "no" })).toBeNull();
    expect(archivoPaisValido({ adm1: [], particionado: false })).toBeNull();
    expect(archivoPaisValido({ adm1: [] })).toBeNull();
    expect(shardValido({ filas: "x" })).toBeNull();
    expect(shardValido(3)).toBeNull();
  });
});

describe("texto del selector", () => {
  const frases = [...Object.values(TEXTO_LUGAR), textoSugerencia("Medellín")];
  it("no usa jerga de la lista negra ni promete nada", () => {
    for (const f of frases) {
      expect(encontrarJerga(f), f).toEqual([]);
      for (const promesa of PROMESAS_PROHIBIDAS) expect(f.toLowerCase()).not.toContain(promesa.toLowerCase());
    }
  });
  it("'No encuentro mi lugar' es la etiqueta fija", () => {
    expect(TEXTO_LUGAR.noEncuentro).toBe("No encuentro mi lugar");
  });
  it("anuncia cada estado al lector de pantalla", () => {
    const base = { cargando: false, falloCarga: false, elegido: null, abierto: true, sugerencias: 3 };
    expect(anuncioLista({ ...base, cargando: true })).toBe(TEXTO_LUGAR.cargando);
    expect(anuncioLista({ ...base, falloCarga: true })).toBe(TEXTO_LUGAR.falloCarga);
    expect(anuncioLista({ ...base, elegido: "Medellín" })).toBe("Lugar elegido: Medellín.");
    expect(anuncioLista({ ...base, abierto: false })).toBe("");
    expect(anuncioLista({ ...base, sugerencias: 0 })).toContain("Sin resultados");
    expect(anuncioLista({ ...base, sugerencias: 0 })).toContain(TEXTO_LUGAR.noEncuentro);
    expect(anuncioLista({ ...base, sugerencias: 1 })).toMatch(/^1 sugerencia,/);
    expect(anuncioLista(base)).toMatch(/^3 sugerencias,/);
  });
});
