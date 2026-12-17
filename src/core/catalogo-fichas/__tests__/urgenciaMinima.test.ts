import { describe, expect, it } from "vitest";
import { FLAGS_VULNERABILIDAD_VACIAS, NIVELES_URGENCIA } from "../../domain/enums";
import type { ResultadoTriage } from "../../triage/contract";
import { calcularPrioridad } from "../../triage/prioridad";
import { motorReglas } from "../../triage/reglas";
import { FICHAS, LISTA_FICHAS } from "../fichas";
import {
  aplicarFichasAlTriaje,
  aplicarUrgenciaMinima,
  banderasDeFichas,
  urgenciaMasGrave,
  urgenciaMinimaDeFicha,
} from "../urgenciaMinima";

const base: ResultadoTriage = {
  categoriaPrimaria: "OTROS",
  categoriasSecundarias: [],
  urgencia: "INFORMATIVO",
  ubicacionTexto: null,
  numeroPersonas: null,
  flags: { ...FLAGS_VULNERABILIDAD_VACIAS },
  confianza: "BAJA",
  resumen: "x",
  fuente: "REGLAS",
};

describe("urgencia mínima", () => {
  it("ATRAPADO es CRITICO_VIDA y nunca otra cosa (no se baja por 'aislado')", () => {
    expect(urgenciaMinimaDeFicha("ATRAPADO")).toBe("CRITICO_VIDA");
  });

  it("BUSCO_PERSONA no fuerza nada (no crea Caso)", () => {
    expect(urgenciaMinimaDeFicha("BUSCO_PERSONA")).toBeNull();
  });

  it("las cinco fichas con padre OTROS que 12b §9.2 señala quedan por encima de INFORMATIVO", () => {
    for (const c of ["SALIR", "AYUDA_MOVILIDAD", "ANIMALES", "NINO_SOLO", "RIESGO_PROTECCION"] as const) {
      expect(urgenciaMinimaDeFicha(c)).not.toBe("INFORMATIVO");
    }
  });

  it("urgenciaMasGrave respeta el orden de NIVELES_URGENCIA y es simétrica", () => {
    for (const a of NIVELES_URGENCIA) {
      for (const b of NIVELES_URGENCIA) {
        expect(urgenciaMasGrave(a, b)).toBe(urgenciaMasGrave(b, a));
        expect(NIVELES_URGENCIA.indexOf(urgenciaMasGrave(a, b))).toBe(Math.min(NIVELES_URGENCIA.indexOf(a), NIVELES_URGENCIA.indexOf(b)));
      }
    }
  });

  it("nunca baja la urgencia: con cualquier ficha el resultado es ≥ de grave que el de entrada", () => {
    for (const ficha of LISTA_FICHAS) {
      for (const u of NIVELES_URGENCIA) {
        const r = aplicarUrgenciaMinima(u, [ficha.codigo]);
        expect(NIVELES_URGENCIA.indexOf(r)).toBeLessThanOrEqual(NIVELES_URGENCIA.indexOf(u));
      }
    }
  });

  it("sin fichas devuelve la urgencia tal cual; con varias gana la más grave", () => {
    expect(aplicarUrgenciaMinima("MODERADO", [])).toBe("MODERADO");
    expect(aplicarUrgenciaMinima("INFORMATIVO", ["COMIDA", "SALIR"])).toBe("URGENTE");
    expect(aplicarUrgenciaMinima("INFORMATIVO", ["COMIDA", "ATRAPADO"])).toBe("CRITICO_VIDA");
  });

  it("una ficha de padre OTROS pasa por delante de higiene en el score (el problema de 12b §9.2)", async () => {
    const higiene = await motorReglas.clasificar({ texto: "Necesitamos artículos de higiene.", canal: "WEB" });
    const salir = aplicarFichasAlTriaje({ ...base }, ["SALIR"]);
    expect(calcularPrioridad(salir).score).toBeGreaterThan(calcularPrioridad(higiene).score);
  });
});

describe("banderas y aplicación al triaje", () => {
  it("ATRAPADO enciende 'atrapados'; EMBARAZO_BEBE enciende embarazadas y niños", () => {
    expect(banderasDeFichas(FLAGS_VULNERABILIDAD_VACIAS, ["ATRAPADO"]).atrapados).toBe(true);
    const f = banderasDeFichas(FLAGS_VULNERABILIDAD_VACIAS, ["EMBARAZO_BEBE"]);
    expect(f).toMatchObject({ embarazadas: true, ninos: true, atrapados: false });
  });

  it("suma a lo que ya había y no muta la entrada", () => {
    const entrada = { ...FLAGS_VULNERABILIDAD_VACIAS, heridos: true };
    const salida = banderasDeFichas(entrada, ["AYUDA_MOVILIDAD"]);
    expect(salida).toMatchObject({ heridos: true, discapacidad: true });
    expect(entrada.discapacidad).toBe(false);
  });

  it("aplicarFichasAlTriaje devuelve una copia y no toca el original", () => {
    const original = { ...base, flags: { ...base.flags } };
    const r = aplicarFichasAlTriaje(original, ["ATRAPADO"]);
    expect(r).not.toBe(original);
    expect(original.urgencia).toBe("INFORMATIVO");
    expect(r.urgencia).toBe("CRITICO_VIDA");
    expect(calcularPrioridad(r).nivel).toBe("CRITICO");
  });

  it("la tabla se lee de fichas.ts: una sola fuente", () => {
    for (const f of LISTA_FICHAS) {
      expect(urgenciaMinimaDeFicha(f.codigo)).toBe(f.creaCaso ? f.urgenciaMinima : null);
    }
    expect(FICHAS.SALIR.codigo).toBe("SALIR");
  });
});
