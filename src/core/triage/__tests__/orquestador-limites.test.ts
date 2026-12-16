import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import type { ResultadoTriage } from "../contract";
import { FLAGS_VULNERABILIDAD_VACIAS } from "../../domain/enums";

vi.mock("../../../lib/env", () => ({ tieneClaudeApi: () => true }));
vi.mock("../ia", () => ({ motorIA: { clasificar: vi.fn() } }));

import { motorTriage, _resetBreaker } from "../orquestador";
import { motorIA } from "../ia";
import { TIMEOUT_IA_MS } from "../limites";

const iaMock = vi.mocked(motorIA.clasificar);

function resultadoIA(sobre: Partial<ResultadoTriage> = {}): ResultadoTriage {
  return {
    categoriaPrimaria: "AGUA_POTABLE",
    categoriasSecundarias: [],
    urgencia: "MODERADO",
    ubicacionTexto: null,
    numeroPersonas: null,
    flags: { ...FLAGS_VULNERABILIDAD_VACIAS },
    confianza: "ALTA",
    resumen: "",
    fuente: "IA",
    ...sobre,
  };
}

beforeEach(() => {
  _resetBreaker();
  iaMock.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("orquestador — tope de tiempo de la IA", () => {
  it("si la IA no responde en ~8 s, cae a reglas (nunca deja esperando)", async () => {
    vi.useFakeTimers();
    iaMock.mockReturnValue(new Promise<ResultadoTriage>(() => {})); // nunca resuelve
    const pendiente = motorTriage.clasificar({ texto: "necesitamos agua", canal: "WEB" });
    await vi.advanceTimersByTimeAsync(TIMEOUT_IA_MS + 1);
    const r = await pendiente;
    expect(r.fuente).toBe("REGLAS");
    expect(r.categoriaPrimaria).toBe("AGUA_POTABLE");
  });

  it("una IA que responde a tiempo se usa y no deja timers colgados", async () => {
    vi.useFakeTimers();
    iaMock.mockResolvedValue(resultadoIA());
    const r = await motorTriage.clasificar({ texto: "necesitamos agua", canal: "WEB" });
    expect(r.fuente).toBe("IA");
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("orquestador — piso de vida: urgencia efectiva = max(reglas, IA)", () => {
  it.each(["hay una persona atrapada bajo los escombros", "mi papá no respira"])(
    "la IA no puede bajar a MODERADO un caso que las reglas ven CRITICO_VIDA: %s",
    async (texto) => {
      iaMock.mockResolvedValue(resultadoIA({ urgencia: "MODERADO" }));
      const r = await motorTriage.clasificar({ texto, canal: "WEB" });
      expect(r.fuente).toBe("IA");
      expect(r.urgencia).toBe("CRITICO_VIDA");
    },
  );

  it("marca la bandera de atrapados cuando las reglas la detectan y la IA no", async () => {
    iaMock.mockResolvedValue(resultadoIA({ urgencia: "URGENTE" }));
    const r = await motorTriage.clasificar({ texto: "hay un niño atrapado", canal: "WEB" });
    expect(r.flags.atrapados).toBe(true);
  });

  it("la IA SÍ puede subir la urgencia por encima de las reglas", async () => {
    iaMock.mockResolvedValue(resultadoIA({ urgencia: "CRITICO_VIDA" }));
    const r = await motorTriage.clasificar({ texto: "necesitamos agua", canal: "WEB" });
    expect(r.urgencia).toBe("CRITICO_VIDA");
  });

  it("si las reglas no ven riesgo de vida, manda el criterio de la IA", async () => {
    iaMock.mockResolvedValue(resultadoIA({ urgencia: "MODERADO" }));
    const r = await motorTriage.clasificar({ texto: "necesitamos agua", canal: "WEB" });
    expect(r.urgencia).toBe("MODERADO");
  });
});
