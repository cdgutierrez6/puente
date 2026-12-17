import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { ATAJOS, MAX_TEXTO, MIN_TEXTO } from "../../solicitar/constantes";
import { agregarAtajo } from "../../solicitar/texto";
import { componerTexto, FRASE_POR_CATEGORIA, MAX_PERSONAS_EN_TEXTO, type SeleccionNecesidades } from "../componerTexto";
import { CATEGORIAS_NECESIDAD, FLAGS_VULNERABILIDAD_VACIAS, type CategoriaNecesidad, type FlagsVulnerabilidad } from "../../../core/domain/enums";
import { problemasDeTexto } from "../../../core/intake/demo";
import { motorReglas } from "../../../core/triage/reglas";
import { calcularPrioridad } from "../../../core/triage/prioridad";
import { NIVELES_PRIORIDAD } from "../../../core/domain/enums";

const CATEGORIA_DE_ATAJO: Record<string, CategoriaNecesidad> = {
  agua: "AGUA_POTABLE",
  comida: "ALIMENTOS",
  medico: "MEDICO",
  refugio: "REFUGIO",
  rescate: "RESCATE_BUSQUEDA",
};

const BANDERAS = Object.keys(FLAGS_VULNERABILIDAD_VACIAS) as (keyof FlagsVulnerabilidad)[];

async function prioridadDe(texto: string) {
  const r = await motorReglas.clasificar({ texto, canal: "WEB" });
  return { ...calcularPrioridad(r), resultado: r };
}

describe("1. equivalencia con ATAJOS (v1)", () => {
  it("cada atajo de v1 tiene su categoría (si se añade un atajo, este test obliga a mapearlo)", () => {
    for (const a of ATAJOS) expect(CATEGORIA_DE_ATAJO[a.id], `atajo "${a.id}" sin categoría`).toBeDefined();
  });

  it.each(ATAJOS.map((a) => [a.id, a] as const))("una sola categoría '%s' = exactamente la frase del atajo", (_id, atajo) => {
    expect(componerTexto({ categorias: [CATEGORIA_DE_ATAJO[atajo.id]] })).toBe(atajo.frase);
    expect(componerTexto({ categorias: [CATEGORIA_DE_ATAJO[atajo.id]] })).toBe(agregarAtajo("", atajo));
  });

  it("varias categorías = lo mismo que pulsar los chips de v1 en el orden fijo de v2", () => {
    const porAtajo = (id: string) => ATAJOS.find((a) => a.id === id)!;
    const v1 = ["rescate", "medico", "agua", "refugio", "comida"].reduce((t, id) => agregarAtajo(t, porAtajo(id)), "");
    const v2 = componerTexto({
      categorias: ["ALIMENTOS", "AGUA_POTABLE", "RESCATE_BUSQUEDA", "REFUGIO", "MEDICO"],
    });
    expect(v2).toBe(v1);
  });

  it("todas las categorías del dominio tienen frase no vacía", () => {
    for (const c of CATEGORIAS_NECESIDAD) expect(FRASE_POR_CATEGORIA[c].length).toBeGreaterThan(MIN_TEXTO);
  });

  it("es determinista: no depende del orden ni de los repetidos", () => {
    expect(componerTexto({ categorias: ["AGUA_POTABLE", "MEDICO", "AGUA_POTABLE"] })).toBe(
      componerTexto({ categorias: ["MEDICO", "AGUA_POTABLE"] }),
    );
  });

  it("sin ninguna selección devuelve vacío (el wizard no debe permitir enviar)", () => {
    expect(componerTexto({ categorias: [] })).toBe("");
    expect(componerTexto({ categorias: [], personas: 0, vulnerabilidad: {} })).toBe("");
  });

  it("solo con vulnerabilidad ya cumple el mínimo del servidor", () => {
    expect(componerTexto({ categorias: [], vulnerabilidad: { ninos: true } }).length).toBeGreaterThanOrEqual(MIN_TEXTO);
  });
});

describe("2. nunca produce teléfono ni dato personal (el servidor responde 422)", () => {
  const seleccionArb: fc.Arbitrary<SeleccionNecesidades> = fc.record({
    categorias: fc.array(fc.constantFrom(...CATEGORIAS_NECESIDAD)),
    personas: fc.option(
      fc.oneof(fc.integer({ min: -5, max: 10_000_000_000 }), fc.double({ noNaN: false }), fc.constant(Infinity)),
      { nil: undefined },
    ),
    vulnerabilidad: fc.record(Object.fromEntries(BANDERAS.map((b) => [b, fc.boolean()])) as Record<keyof FlagsVulnerabilidad, fc.Arbitrary<boolean>>),
  });

  it("para cualquier selección, el guardia de PII del intake no encuentra nada", () => {
    fc.assert(
      fc.property(seleccionArb, (sel) => {
        expect(problemasDeTexto("texto", componerTexto(sel))).toEqual([]);
      }),
      { numRuns: 500 },
    );
  });

  it("personas gigantes se acotan: nunca más de 3 dígitos seguidos", () => {
    const texto = componerTexto({ categorias: ["AGUA_POTABLE"], personas: 3_001_234_567 });
    expect(texto).toContain(`Somos ${MAX_PERSONAS_EN_TEXTO} personas.`);
    expect(texto).not.toMatch(/\d{4,}/);
  });

  it("personas inválidas (NaN, negativo, 0, decimales) no ensucian el texto", () => {
    for (const p of [NaN, -3, 0, 0.4, null, undefined, Infinity]) {
      const t = componerTexto({ categorias: ["AGUA_POTABLE"], personas: p as number });
      expect(t).not.toMatch(/NaN|-|undefined|null/);
    }
    expect(componerTexto({ categorias: [], personas: 4.9 })).toBe("Somos 4 personas.");
  });

  it("no emite '#', arrobas ni vías (patrones de dirección o correo)", () => {
    const todo = componerTexto({
      categorias: [...CATEGORIAS_NECESIDAD],
      personas: 12,
      vulnerabilidad: Object.fromEntries(BANDERAS.map((b) => [b, true])),
    });
    expect(todo).not.toMatch(/[#@]/);
    expect(todo.length).toBeLessThanOrEqual(MAX_TEXTO);
  });
});

describe("3. la prioridad del triaje por reglas no empeora", () => {
  it.each(ATAJOS.map((a) => [a.id, a] as const))("atajo '%s': misma prioridad que el texto de v1", async (_id, atajo) => {
    const v1 = await prioridadDe(atajo.frase);
    const v2 = await prioridadDe(componerTexto({ categorias: [CATEGORIA_DE_ATAJO[atajo.id]] }));
    expect(v2.score).toBe(v1.score);
    expect(v2.nivel).toBe(v1.nivel);
  });

  it("las categorías nuevas (higiene, comunicación) se reconocen como tales y no caen en OTROS", async () => {
    expect((await prioridadDe(componerTexto({ categorias: ["HIGIENE"] }))).resultado.categoriaPrimaria).toBe("HIGIENE");
    expect((await prioridadDe(componerTexto({ categorias: ["COMUNICACION"] }))).resultado.categoriaPrimaria).toBe("COMUNICACION");
  });

  it("añadir personas o vulnerabilidad nunca baja el score ni el nivel", async () => {
    const rango = (n: (typeof NIVELES_PRIORIDAD)[number]) => NIVELES_PRIORIDAD.indexOf(n); // 0 = más grave
    for (const categoria of CATEGORIAS_NECESIDAD) {
      const base = await prioridadDe(componerTexto({ categorias: [categoria] }));
      for (const bandera of BANDERAS) {
        const con = await prioridadDe(componerTexto({ categorias: [categoria], personas: 5, vulnerabilidad: { [bandera]: true } }));
        expect(con.score, `${categoria}+${bandera}`).toBeGreaterThanOrEqual(base.score);
        expect(rango(con.nivel), `${categoria}+${bandera}`).toBeLessThanOrEqual(rango(base.nivel));
      }
    }
  });

  it("cada bandera elegida llega al triaje como bandera activa", async () => {
    for (const bandera of BANDERAS) {
      const { resultado } = await prioridadDe(componerTexto({ categorias: [], vulnerabilidad: { [bandera]: true } }));
      expect(resultado.flags[bandera], bandera).toBe(true);
    }
  });

  it("'atrapados' eleva a CRITICO aunque la categoría sea solo agua", async () => {
    const { nivel } = await prioridadDe(componerTexto({ categorias: ["AGUA_POTABLE"], vulnerabilidad: { atrapados: true } }));
    expect(nivel).toBe("CRITICO");
  });

  it("el número de personas se lee bien (1 y N)", async () => {
    expect((await prioridadDe(componerTexto({ categorias: ["AGUA_POTABLE"], personas: 7 }))).resultado.numeroPersonas).toBe(7);
    expect(componerTexto({ categorias: [], personas: 1 })).toBe("Soy una persona sola.");
  });
});
