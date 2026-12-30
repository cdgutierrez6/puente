import { textoPaso } from "../../ui/Paso";
import { describe, expect, it } from "vitest";
import { CATEGORIAS_NECESIDAD, FLAGS_VULNERABILIDAD_VACIAS } from "../../../core/domain/enums";
import { NOMBRES_ICONO } from "../../ui/iconos";
import { MAX_PERSONAS_EN_TEXTO } from "../componerTexto";
import {
  FICHA_POR_CATEGORIA,
  FICHA_VULNERABILIDAD,
  ORDEN_FICHAS,
  PASO_DEL_BLOQUEO,
  PASO_LUGAR,
  PASO_NECESIDAD,
  PASO_PERSONAS,
  PASO_REVISION,
  PASO_UBICACION,
  OPCIONES_PAIS,
  RESPUESTAS_INICIALES,
  TOTAL_PASOS,
  numeroDePaso,
  recorridoDePasos,
  totalPasos,
  acotarPersonas,
  alternarCategoria,
  codigoMunicipio,
  errorDelPaso,
  haySenalDePeligro,
  motivoBloqueo,
  nombreDelLugar,
  pasoAnterior,
  pasoSiguiente,
  type Respuestas,
} from "../respuestas";
import { TITULOS_PASO } from "../textos";

const listo: Respuestas = {
  ...RESPUESTAS_INICIALES,
  departamento: { tipo: "opcion", codigo: "05", nombre: "Antioquia" },
  municipio: { tipo: "opcion", codigo: "05001", nombre: "Medellín" },
  categorias: ["AGUA_POTABLE"],
  consentimiento: true,
};

describe("fichas: mapeo 1:1 con CategoriaNecesidad", () => {
  it("cada categoría del contrato tiene ficha, con un icono que existe, y aparece una sola vez", () => {
    expect([...ORDEN_FICHAS].sort()).toEqual([...CATEGORIAS_NECESIDAD].sort());
    for (const c of CATEGORIAS_NECESIDAD) {
      expect(NOMBRES_ICONO, c).toContain(FICHA_POR_CATEGORIA[c].icono);
      expect(FICHA_POR_CATEGORIA[c].etiqueta.length).toBeGreaterThan(2);
    }
  });
  it("hay una ficha por cada bandera de vulnerabilidad del contrato", () => {
    expect(FICHA_VULNERABILIDAD.map((f) => f.clave).sort()).toEqual(Object.keys(FLAGS_VULNERABILIDAD_VACIAS).sort());
    for (const f of FICHA_VULNERABILIDAD) expect(NOMBRES_ICONO).toContain(f.icono);
  });
  it("hay un título por paso y uno para la confirmación", () => {
    expect(TITULOS_PASO).toHaveLength(TOTAL_PASOS + 1);
  });
  it("Colombia es la primera opción de país y no se repite ningún código", () => {
    expect(OPCIONES_PAIS[0].codigo).toBe("CO");
    expect(new Set(OPCIONES_PAIS.map((o) => o.codigo)).size).toBe(OPCIONES_PAIS.length);
  });
});

describe("motivoBloqueo (qué impide enviar)", () => {
  it("completo = null", () => expect(motivoBloqueo(listo, false)).toBeNull());
  it("fuera de Colombia manda sobre todo lo demás", () => {
    expect(motivoBloqueo({ ...listo, pais: { tipo: "opcion", codigo: "VE", nombre: "Venezuela" } }, false)).toBe("fuera-de-colombia");
    expect(motivoBloqueo({ ...listo, pais: { tipo: "no-encuentro", referencia: "" } }, false)).toBe("fuera-de-colombia");
    expect(motivoBloqueo({ ...listo, pais: null }, true)).toBe("fuera-de-colombia");
  });
  it("sin municipio válido: falta, 'No encuentro mi lugar' o código que no es DANE", () => {
    expect(motivoBloqueo({ ...listo, municipio: null }, false)).toBe("sin-municipio");
    expect(motivoBloqueo({ ...listo, municipio: { tipo: "no-encuentro", referencia: "mi barrio" } }, false)).toBe("sin-municipio");
    expect(codigoMunicipio({ ...listo, municipio: { tipo: "opcion", codigo: "5001", nombre: "x" } })).toBeNull();
    expect(codigoMunicipio({ ...listo, municipio: { tipo: "opcion", codigo: "0500a", nombre: "x" } })).toBeNull();
    expect(codigoMunicipio(listo)).toBe("05001");
  });
  it("sin necesidad elegida", () => expect(motivoBloqueo({ ...listo, categorias: [] }, false)).toBe("sin-necesidad"));
  it("la casilla se exige en AUTO_REPORTE, y siempre sin datos reales", () => {
    expect(motivoBloqueo({ ...listo, consentimiento: false }, false)).toBe("sin-consentimiento");
    expect(motivoBloqueo({ ...listo, consentimiento: false, porOtraPersona: true }, false)).toBeNull();
    expect(motivoBloqueo({ ...listo, consentimiento: false }, true)).toBe("sin-consentimiento");
    expect(motivoBloqueo({ ...listo, consentimiento: false, porOtraPersona: true }, true)).toBe("sin-consentimiento");
  });
  it("cada bloqueo tiene el paso donde se corrige", () => {
    expect(PASO_DEL_BLOQUEO).toEqual({
      "fuera-de-colombia": PASO_LUGAR,
      "sin-municipio": PASO_LUGAR,
      "sin-necesidad": PASO_NECESIDAD,
      "sin-consentimiento": PASO_REVISION,
    });
  });
});

describe("errorDelPaso", () => {
  it("paso 1 pide municipio; paso 2 pide una necesidad; 3 y 4 nunca bloquean", () => {
    expect(errorDelPaso(PASO_LUGAR, RESPUESTAS_INICIALES, false)).toMatch(/municipio/i);
    expect(errorDelPaso(PASO_NECESIDAD, { ...listo, categorias: [] }, false)).toMatch(/al menos una/i);
    expect(errorDelPaso(PASO_PERSONAS, RESPUESTAS_INICIALES, false)).toBeNull();
    expect(errorDelPaso(PASO_UBICACION, RESPUESTAS_INICIALES, false)).toBeNull();
  });
  it("un paso no se queja de lo que corresponde a otro", () => {
    expect(errorDelPaso(PASO_LUGAR, listo, false)).toBeNull();
    expect(errorDelPaso(PASO_NECESIDAD, listo, false)).toBeNull();
    expect(errorDelPaso(PASO_REVISION, { ...listo, consentimiento: false }, false)).toMatch(/casilla/i);
    expect(errorDelPaso(PASO_REVISION, { ...listo, consentimiento: false }, true)).toMatch(/casilla/i);
  });
});

describe("navegación", () => {
  it("con datos reales recorre 1..5 en orden", () => {
    expect([1, 2, 3, 4].map((p) => pasoSiguiente(p as 1 | 2 | 3 | 4, false))).toEqual([2, 3, 4, 5]);
    expect(pasoSiguiente(PASO_REVISION, false)).toBe(PASO_REVISION);
    expect(pasoAnterior(PASO_LUGAR, false)).toBe(PASO_LUGAR);
  });
  it("en demo se salta el paso 4 (no se pide ubicación ni teléfono) en los dos sentidos", () => {
    expect(pasoSiguiente(PASO_PERSONAS, true)).toBe(PASO_REVISION);
    expect(pasoAnterior(PASO_REVISION, true)).toBe(PASO_PERSONAS);
  });
});

describe("utilidades", () => {
  it("acotarPersonas", () => {
    expect(acotarPersonas(0)).toBe(1);
    expect(acotarPersonas(-4)).toBe(1);
    expect(acotarPersonas(NaN)).toBe(1);
    expect(acotarPersonas(3.9)).toBe(3);
    expect(acotarPersonas(5000)).toBe(MAX_PERSONAS_EN_TEXTO);
  });
  it("alternarCategoria agrega, quita y no muta", () => {
    const a = ["AGUA_POTABLE"] as const;
    expect(alternarCategoria(a, "MEDICO")).toEqual(["AGUA_POTABLE", "MEDICO"]);
    expect(alternarCategoria(a, "AGUA_POTABLE")).toEqual([]);
    expect(a).toEqual(["AGUA_POTABLE"]);
  });
  it("señal de peligro: rescate, atrapados o heridos", () => {
    expect(haySenalDePeligro(listo)).toBe(false);
    expect(haySenalDePeligro({ ...listo, categorias: ["RESCATE_BUSQUEDA"] })).toBe(true);
    expect(haySenalDePeligro({ ...listo, vulnerabilidad: { ...FLAGS_VULNERABILIDAD_VACIAS, heridos: true } })).toBe(true);
    expect(haySenalDePeligro({ ...listo, vulnerabilidad: { ...FLAGS_VULNERABILIDAD_VACIAS, ninos: true } })).toBe(false);
  });
  it("nombreDelLugar", () => {
    expect(nombreDelLugar(listo)).toBe("Medellín, Antioquia");
  });
});

describe("recorrido y contador (D2)", () => {
  it("datos reales: 1..5, total 5, el número mostrado es el paso (flujo sin cambios)", () => {
    expect(recorridoDePasos(false)).toEqual([1, 2, 3, 4, 5]);
    expect(totalPasos(false)).toBe(5);
    expect(TOTAL_PASOS).toBe(totalPasos(false));
    for (const p of [1, 2, 3, 4, 5] as const) expect(numeroDePaso(p, false)).toBe(p);
  });
  it("demo: sin paso 4, total 4, revisión es el 4", () => {
    expect(recorridoDePasos(true)).toEqual([1, 2, 3, 5]);
    expect(totalPasos(true)).toBe(4);
    expect(numeroDePaso(PASO_REVISION, true)).toBe(4);
  });
  it("INVARIANTE: al avanzar los números mostrados son consecutivos, sin saltos visibles", () => {
    for (const demo of [false, true]) {
      const vistos: number[] = [];
      let p: 1 | 2 | 3 | 4 | 5 = PASO_LUGAR;
      for (;;) {
        vistos.push(numeroDePaso(p, demo));
        const sig = pasoSiguiente(p, demo);
        if (sig === p) break;
        p = sig;
      }
      expect(vistos).toEqual(vistos.map((_, i) => i + 1));
      expect(p).toBe(PASO_REVISION);
    }
  });
  it("retroceder desde la revisión recorre los mismos pasos en orden inverso", () => {
    for (const demo of [false, true]) {
      const atras: number[] = [];
      let p: 1 | 2 | 3 | 4 | 5 = PASO_REVISION;
      for (;;) {
        atras.push(p);
        const ant = pasoAnterior(p, demo);
        if (ant === p) break;
        p = ant;
      }
      expect(atras).toEqual([...recorridoDePasos(demo)].reverse());
      expect(p).toBe(PASO_LUGAR);
    }
  });
  it("el texto del contador en demo es 'Paso 4 de 4' en la revisión", () => {
    expect(textoPaso(numeroDePaso(PASO_REVISION, true), totalPasos(true))).toBe("Paso 4 de 4");
  });
});
