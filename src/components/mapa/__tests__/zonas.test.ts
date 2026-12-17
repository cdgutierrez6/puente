import { describe, expect, it } from "vitest";
import {
  NIVELES,
  ORDEN_NIVELES,
  RespuestaMapaInvalida,
  leerZonas,
  nivelDeZona,
  ordenarPorCriticidad,
  resumenZona,
  type ZonaMapa,
} from "../zonas";

const zona = (p: Partial<ZonaMapa> & { nombre: string }): ZonaMapa => ({
  codMpio: p.nombre,
  lat: 4.6,
  lng: -74,
  total: 5,
  criticos: 0,
  desactualizados: 0,
  ...p,
});

describe("nivelDeZona", () => {
  it.each([
    [{ total: 5, criticos: 0 }, "activa"],
    [{ total: 6, criticos: 0 }, "alta"],
    [{ total: 5, criticos: 1 }, "critico"],
    [{ total: 80, criticos: 2 }, "critico"],
  ] as const)("%j => %s", (z, esperado) => {
    expect(nivelDeZona(z)).toBe(esperado);
  });
});

describe("ordenarPorCriticidad", () => {
  it("ordena crítico > alta > activa, y dentro del nivel por críticas, total y nombre", () => {
    const entrada = [
      zona({ nombre: "Activa B", total: 5 }),
      zona({ nombre: "Alta", total: 20 }),
      zona({ nombre: "Crítica pocas", total: 5, criticos: 1 }),
      zona({ nombre: "Crítica muchas", total: 9, criticos: 4 }),
      zona({ nombre: "Activa A", total: 5 }),
    ];
    expect(ordenarPorCriticidad(entrada).map((z) => z.nombre)).toEqual([
      "Crítica muchas",
      "Crítica pocas",
      "Alta",
      "Activa A",
      "Activa B",
    ]);
  });

  it("no muta la entrada", () => {
    const entrada = [zona({ nombre: "B" }), zona({ nombre: "A", criticos: 1 })];
    ordenarPorCriticidad(entrada);
    expect(entrada.map((z) => z.nombre)).toEqual(["B", "A"]);
  });

  it("ordena con la collation del español (Ñ, tildes)", () => {
    const nombres = ordenarPorCriticidad([zona({ nombre: "Ñapa" }), zona({ nombre: "Ocaña" }), zona({ nombre: "Ábrego" })]).map(
      (z) => z.nombre,
    );
    expect(nombres).toEqual(["Ábrego", "Ñapa", "Ocaña"]);
  });
});

describe("niveles: el color nunca es el único canal", () => {
  it("cada nivel tiene una forma distinta y una etiqueta de texto", () => {
    const formas = ORDEN_NIVELES.map((n) => NIVELES[n].forma);
    expect(new Set(formas).size).toBe(ORDEN_NIVELES.length);
    for (const n of ORDEN_NIVELES) expect(NIVELES[n].etiqueta.length).toBeGreaterThan(0);
  });

  it("ORDEN_NIVELES cubre todos los niveles definidos", () => {
    expect([...ORDEN_NIVELES].sort()).toEqual(Object.keys(NIVELES).sort());
  });
});

describe("resumenZona", () => {
  it("singulariza y omite lo que es cero", () => {
    expect(resumenZona(zona({ nombre: "Cali", total: 1 }))).toBe("Cali: Activa, 1 solicitud activa");
  });
  it("incluye críticas y desactualizadas con plural correcto", () => {
    expect(resumenZona(zona({ nombre: "Cali", total: 12, criticos: 2, desactualizados: 1 }))).toBe(
      "Cali: Crítica, 12 solicitudes activas, 2 críticas, 1 desactualizada",
    );
  });
});

describe("leerZonas", () => {
  const valida = { codMpio: "76001", nombre: "Cali", lat: 3.4, lng: -76.5, total: 7, criticos: 1, desactualizados: 0 };

  it("acepta la forma del contrato, incluida la lista vacía", () => {
    expect(leerZonas({ data: [valida] })).toEqual([valida]);
    expect(leerZonas({ data: [] })).toEqual([]);
  });

  it("descarta campos extra (no se filtra nada que el contrato no declare)", () => {
    expect(leerZonas({ data: [{ ...valida, telefono: "3001112233" }] })[0]).not.toHaveProperty("telefono");
  });

  it.each([
    ["null", null],
    ["sin data", {}],
    ["data no arreglo", { data: "x" }],
    ["zona no objeto", { data: [1] }],
    ["sin nombre", { data: [{ ...valida, nombre: undefined }] }],
    ["lat fuera de rango", { data: [{ ...valida, lat: 91 }] }],
    ["lng NaN", { data: [{ ...valida, lng: Number.NaN }] }],
    ["total como texto", { data: [{ ...valida, total: "7" }] }],
  ])("rechaza %s", (_nombre, json) => {
    expect(() => leerZonas(json)).toThrow(RespuestaMapaInvalida);
  });
});
