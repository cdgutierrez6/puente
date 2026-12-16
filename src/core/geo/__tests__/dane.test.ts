import { describe, it, expect } from "vitest";
import { huellaEntrada, planificarUnidadesDane, type DepartamentoDane, type MunicipioDane } from "../dane";
import { nivelDeRuta } from "../ruta";

const DEPTOS: DepartamentoDane[] = [
  { codDane: "05", nombre: "Antioquia" },
  { codDane: "66", nombre: "Risaralda" },
];
const MPIOS: MunicipioDane[] = [
  { codDane: "05001", codDepto: "05", nombre: "Medellín", lat: 6.24, lng: -75.57 },
  { codDane: "66001", codDepto: "66", nombre: "Pereira", lat: null, lng: null },
];

describe("planificarUnidadesDane", () => {
  const plan = planificarUnidadesDane(DEPTOS, MPIOS);

  it("hay exactamente una unidad por municipio con su legacyCodDane (1:1)", () => {
    expect(plan.municipios.map((m) => m.legacyCodDane)).toEqual(["05001", "66001"]);
  });

  it("copia nombre y centroide tal cual, incluido null (no inventa coordenadas)", () => {
    expect(plan.municipios[0]).toMatchObject({ nombre: "Medellín", lat: 6.24, lng: -75.57 });
    expect(plan.municipios[1]).toMatchObject({ lat: null, lng: null });
    expect(plan.departamentos.every((d) => d.lat === null && d.lng === null)).toBe(true);
  });

  it("la ruta lleva país/departamento/municipio y su nivel coincide con el campo nivel", () => {
    expect(plan.municipios[0].ruta).toBe("CO/05/05001");
    for (const u of [...plan.departamentos, ...plan.municipios]) expect(nivelDeRuta(u.ruta)).toBe(u.nivel);
  });

  it("los departamentos no tienen legacyCodDane (ese campo es solo de municipios)", () => {
    expect(plan.departamentos.every((d) => d.legacyCodDane === null)).toBe(true);
  });

  it("falla fuerte con tablas vacías en lugar de planificar 'nada'", () => {
    expect(() => planificarUnidadesDane([], MPIOS)).toThrow(/seed:geo/);
    expect(() => planificarUnidadesDane(DEPTOS, [])).toThrow(/seed:geo/);
  });

  it("falla si el municipio apunta a un departamento inexistente o que no embebe", () => {
    expect(() => planificarUnidadesDane(DEPTOS, [{ ...MPIOS[0], codDepto: "99" }])).toThrow(/inexistente/);
    expect(() => planificarUnidadesDane(DEPTOS, [{ ...MPIOS[0], codDane: "66001" }])).toThrow(/no embebe/);
  });

  it("la huella no depende del orden de entrada y cambia si cambia un dato", () => {
    expect(huellaEntrada([...DEPTOS].reverse(), [...MPIOS].reverse())).toBe(plan.sha256);
    expect(huellaEntrada(DEPTOS, [{ ...MPIOS[0], lat: 6.25 }, MPIOS[1]])).not.toBe(plan.sha256);
  });
});
