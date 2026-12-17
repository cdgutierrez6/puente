import { describe, it, expect } from "vitest";
import { buscarMunicipios, etiquetaMunicipio, municipiosDeRespuesta, normalizarBusqueda, type Municipio } from "../municipios";

const lista: Municipio[] = [
  { codDane: "05001", nombre: "Medellín", depto: "Antioquia" },
  { codDane: "11001", nombre: "Bogotá, D.C.", depto: "Bogotá D.C." },
  { codDane: "66001", nombre: "Pereira", depto: "Risaralda" },
  { codDane: "66170", nombre: "Dosquebradas", depto: "Risaralda" },
  { codDane: "76001", nombre: "Santiago de Cali", depto: "Valle del Cauca" },
  { codDane: "68001", nombre: "San José de Cúcuta", depto: "Norte de Santander" },
  { codDane: "13001", nombre: "Cartagena de Indias", depto: "Bolívar" },
];

describe("buscarMunicipios", () => {
  it("ignora tildes y mayúsculas", () => {
    expect(buscarMunicipios(lista, "BOGOTA")[0].codDane).toBe("11001");
    expect(buscarMunicipios(lista, "medellin")[0].codDane).toBe("05001");
  });

  it("no sugiere nada con menos de 2 caracteres", () => {
    expect(buscarMunicipios(lista, "p")).toEqual([]);
    expect(buscarMunicipios(lista, "  ")).toEqual([]);
  });

  it("prefiere el nombre que empieza igual, luego palabras internas, luego el departamento", () => {
    const codigos = buscarMunicipios(lista, "ri").map((m) => m.codDane);
    // "Risaralda" (depto) coincide para Pereira y Dosquebradas; "Cartagena de Indias" no empieza con "ri" ni palabra.
    expect(codigos).toContain("66001");
    expect(buscarMunicipios(lista, "jose")[0].codDane).toBe("68001"); // palabra interna
    expect(buscarMunicipios(lista, "per")[0].codDane).toBe("66001"); // prefijo
  });

  it("respeta el límite", () => {
    expect(buscarMunicipios(lista, "de", 2)).toHaveLength(2);
  });

  it("sin coincidencias devuelve lista vacía", () => {
    expect(buscarMunicipios(lista, "zzzz")).toEqual([]);
  });
});

describe("utilidades", () => {
  it("etiquetaMunicipio y normalizarBusqueda", () => {
    expect(etiquetaMunicipio(lista[2])).toBe("Pereira — Risaralda");
    expect(normalizarBusqueda("  ÁÉÍÓÚ ñ ")).toBe("aeiou n");
  });

  it("municipiosDeRespuesta descarta entradas mal formadas", () => {
    expect(municipiosDeRespuesta({ data: [lista[0], { codDane: 1 }, null, "x"] })).toEqual([lista[0]]);
    expect(municipiosDeRespuesta(null)).toEqual([]);
    expect(municipiosDeRespuesta({ data: "no" })).toEqual([]);
  });
});
