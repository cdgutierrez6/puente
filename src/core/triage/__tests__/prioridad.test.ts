import { describe, it, expect } from "vitest";
import { calcularPrioridad } from "../prioridad";
import type { ResultadoTriage } from "../contract";
import { FLAGS_VULNERABILIDAD_VACIAS } from "../../domain/enums";

function resultado(over: Partial<ResultadoTriage>): ResultadoTriage {
  return {
    categoriaPrimaria: "OTROS",
    categoriasSecundarias: [],
    urgencia: "MODERADO",
    ubicacionTexto: null,
    numeroPersonas: null,
    flags: { ...FLAGS_VULNERABILIDAD_VACIAS },
    confianza: "MEDIA",
    resumen: "",
    fuente: "REGLAS",
    ...over,
  };
}

describe("calcularPrioridad — nivel (START + escalado por vulnerabilidad)", () => {
  it("CRITICO_VIDA siempre es nivel CRITICO", () => {
    expect(calcularPrioridad(resultado({ urgencia: "CRITICO_VIDA" })).nivel).toBe("CRITICO");
  });

  it("URGENTE escala a CRITICO si hay atrapados o heridos", () => {
    const flags = { ...FLAGS_VULNERABILIDAD_VACIAS, atrapados: true };
    expect(calcularPrioridad(resultado({ urgencia: "URGENTE", flags })).nivel).toBe("CRITICO");
  });

  it("URGENTE sin riesgo vital es ALTO", () => {
    expect(calcularPrioridad(resultado({ urgencia: "URGENTE" })).nivel).toBe("ALTO");
  });

  it("MODERADO escala a ALTO si hay algún vulnerable", () => {
    const flags = { ...FLAGS_VULNERABILIDAD_VACIAS, ninos: true };
    expect(calcularPrioridad(resultado({ urgencia: "MODERADO", flags })).nivel).toBe("ALTO");
  });

  it("INFORMATIVO sin flags se queda INFORMATIVO", () => {
    expect(calcularPrioridad(resultado({ urgencia: "INFORMATIVO" })).nivel).toBe("INFORMATIVO");
  });

  it("la urgencia marca el piso: nunca desescala", () => {
    // CRITICO_VIDA sin flags sigue siendo CRITICO
    expect(calcularPrioridad(resultado({ urgencia: "CRITICO_VIDA" })).nivel).toBe("CRITICO");
  });
});

describe("calcularPrioridad — score (orden estable, la vida gana)", () => {
  it("un rescate crítico-vida con atrapados supera a un pedido de agua moderado con muchas personas", () => {
    const rescate = calcularPrioridad(
      resultado({
        categoriaPrimaria: "RESCATE_BUSQUEDA",
        urgencia: "CRITICO_VIDA",
        flags: { ...FLAGS_VULNERABILIDAD_VACIAS, atrapados: true },
        numeroPersonas: 1,
      }),
    );
    const agua = calcularPrioridad(
      resultado({
        categoriaPrimaria: "AGUA_POTABLE",
        urgencia: "MODERADO",
        numeroPersonas: 5000,
      }),
    );
    expect(rescate.score).toBeGreaterThan(agua.score);
  });

  it("el aporte por nº de personas está topado (no domina a la urgencia)", () => {
    const pocas = calcularPrioridad(resultado({ urgencia: "MODERADO", numeroPersonas: 2 }));
    const muchas = calcularPrioridad(resultado({ urgencia: "MODERADO", numeroPersonas: 99999 }));
    // La diferencia por personas nunca puede exceder el techo definido (100).
    expect(muchas.score - pocas.score).toBeLessThanOrEqual(100);
  });

  it("un URGENTE con pocas personas supera a un MODERADO con muchísimas (la urgencia manda)", () => {
    const urgentePocas = calcularPrioridad(
      resultado({ categoriaPrimaria: "MEDICO", urgencia: "URGENTE", numeroPersonas: 1 }),
    );
    const moderadoMuchas = calcularPrioridad(
      resultado({ categoriaPrimaria: "ALIMENTOS", urgencia: "MODERADO", numeroPersonas: 99999 }),
    );
    expect(urgentePocas.score).toBeGreaterThan(moderadoMuchas.score);
  });
});

describe("calcularNivel — ramas discriminantes", () => {
  it("MODERADO sin flags → MEDIO", () => {
    expect(calcularPrioridad(resultado({ urgencia: "MODERADO" })).nivel).toBe("MEDIO");
  });

  it("INFORMATIVO con vulnerabilidad → MEDIO", () => {
    const flags = { ...FLAGS_VULNERABILIDAD_VACIAS, adultosMayores: true };
    expect(calcularPrioridad(resultado({ urgencia: "INFORMATIVO", flags })).nivel).toBe("MEDIO");
  });

  it("URGENTE con flag NO vital (solo niños) queda ALTO, no CRITICO", () => {
    const flags = { ...FLAGS_VULNERABILIDAD_VACIAS, ninos: true };
    expect(calcularPrioridad(resultado({ urgencia: "URGENTE", flags })).nivel).toBe("ALTO");
  });
});
