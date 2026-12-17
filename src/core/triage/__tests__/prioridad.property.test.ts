import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { calcularPrioridad } from "../prioridad";
import type { ResultadoTriage } from "../contract";
import {
  CATEGORIAS_NECESIDAD,
  NIVELES_URGENCIA,
  NIVELES_PRIORIDAD,
  type FlagsVulnerabilidad,
  type NivelUrgencia,
} from "../../domain/enums";

/**
 * Invariante de seguridad de la priorización: agravar un caso (más urgencia, más banderas, más
 * personas) jamás puede BAJAR su prioridad. Si lo hiciera, reportar más gravedad despriorizaría
 * a la víctima.
 */
const NUM_RUNS = 100;

// De MÁS a MENOS urgente; el índice menor es más grave.
const ORDEN_URGENCIA: readonly NivelUrgencia[] = NIVELES_URGENCIA;
// NIVELES_PRIORIDAD también está de más a menos grave.
const gravedadNivel = (n: (typeof NIVELES_PRIORIDAD)[number]): number => NIVELES_PRIORIDAD.length - NIVELES_PRIORIDAD.indexOf(n);
const gravedadUrgencia = (u: NivelUrgencia): number => ORDEN_URGENCIA.length - ORDEN_URGENCIA.indexOf(u);

const flags: fc.Arbitrary<FlagsVulnerabilidad> = fc.record({
  ninos: fc.boolean(),
  adultosMayores: fc.boolean(),
  discapacidad: fc.boolean(),
  embarazadas: fc.boolean(),
  heridos: fc.boolean(),
  atrapados: fc.boolean(),
});

const triage: fc.Arbitrary<ResultadoTriage> = fc.record({
  categoriaPrimaria: fc.constantFrom(...CATEGORIAS_NECESIDAD),
  categoriasSecundarias: fc.constant([]),
  urgencia: fc.constantFrom(...NIVELES_URGENCIA),
  ubicacionTexto: fc.constant(null),
  numeroPersonas: fc.option(fc.integer({ min: 0, max: 1000 }), { nil: null }),
  flags,
  confianza: fc.constantFrom("BAJA" as const, "MEDIA" as const, "ALTA" as const),
  resumen: fc.constant("resumen"),
  fuente: fc.constantFrom("IA" as const, "REGLAS" as const),
});

const conUrgencia = (r: ResultadoTriage, urgencia: NivelUrgencia): ResultadoTriage => ({ ...r, urgencia });

describe("calcularPrioridad — propiedades", () => {
  it("subir la urgencia nunca baja el score ni el nivel", () => {
    fc.assert(
      fc.property(triage, fc.constantFrom(...NIVELES_URGENCIA), fc.constantFrom(...NIVELES_URGENCIA), (r, u1, u2) => {
        const [menos, mas] = gravedadUrgencia(u1) <= gravedadUrgencia(u2) ? [u1, u2] : [u2, u1];
        const base = calcularPrioridad(conUrgencia(r, menos));
        const subida = calcularPrioridad(conUrgencia(r, mas));
        expect(subida.score).toBeGreaterThanOrEqual(base.score);
        expect(gravedadNivel(subida.nivel)).toBeGreaterThanOrEqual(gravedadNivel(base.nivel));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("activar una bandera de vulnerabilidad nunca baja el score ni el nivel", () => {
    fc.assert(
      fc.property(triage, fc.constantFrom(...(Object.keys({ ninos: 1, adultosMayores: 1, discapacidad: 1, embarazadas: 1, heridos: 1, atrapados: 1 }) as (keyof FlagsVulnerabilidad)[])), (r, bandera) => {
        const base = calcularPrioridad({ ...r, flags: { ...r.flags, [bandera]: false } });
        const agravada = calcularPrioridad({ ...r, flags: { ...r.flags, [bandera]: true } });
        expect(agravada.score).toBeGreaterThanOrEqual(base.score);
        expect(gravedadNivel(agravada.nivel)).toBeGreaterThanOrEqual(gravedadNivel(base.nivel));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("más personas nunca baja el score (y el aporte está acotado)", () => {
    fc.assert(
      fc.property(triage, fc.integer({ min: 0, max: 500 }), fc.integer({ min: 0, max: 500 }), (r, a, b) => {
        const [menos, mas] = a <= b ? [a, b] : [b, a];
        const s1 = calcularPrioridad({ ...r, numeroPersonas: menos }).score;
        const s2 = calcularPrioridad({ ...r, numeroPersonas: mas }).score;
        expect(s2).toBeGreaterThanOrEqual(s1);
        // El tope evita que una cifra enorme tape un caso crítico-vida: 100 de aporte como máximo.
        const sinPersonas = calcularPrioridad({ ...r, numeroPersonas: 0 }).score;
        expect(s2 - sinPersonas).toBeLessThanOrEqual(100);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("la urgencia es piso: CRITICO_VIDA siempre es CRITICO; el nivel nunca baja de lo que da la urgencia sola", () => {
    fc.assert(
      fc.property(triage, (r) => {
        expect(calcularPrioridad(conUrgencia(r, "CRITICO_VIDA")).nivel).toBe("CRITICO");
        const sinFlags = { ninos: false, adultosMayores: false, discapacidad: false, embarazadas: false, heridos: false, atrapados: false };
        const piso = calcularPrioridad({ ...r, flags: sinFlags }).nivel;
        expect(gravedadNivel(calcularPrioridad(r).nivel)).toBeGreaterThanOrEqual(gravedadNivel(piso));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("es determinista y su score es un entero finito", () => {
    fc.assert(
      fc.property(triage, (r) => {
        const a = calcularPrioridad(r);
        expect(calcularPrioridad(r)).toEqual(a);
        expect(Number.isInteger(a.score)).toBe(true);
        expect(a.score).toBeGreaterThan(0);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
