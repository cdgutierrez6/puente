import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import type { ResultadoTriage } from "../contract";
import { FLAGS_VULNERABILIDAD_VACIAS } from "../../domain/enums";

// Con API disponible y motorIA controlado, probamos el circuit-breaker (rama inalcanzable
// por la suite anterior).
vi.mock("../../../lib/env", () => ({ tieneClaudeApi: () => true }));
vi.mock("../ia", () => ({ motorIA: { clasificar: vi.fn() } }));

import { motorTriage, _resetBreaker } from "../orquestador";
import { motorIA } from "../ia";

const iaMock = vi.mocked(motorIA.clasificar);
const entrada = { texto: "necesitamos agua", canal: "WEB" as const };
const exitoIA: ResultadoTriage = {
  categoriaPrimaria: "AGUA_POTABLE",
  categoriasSecundarias: [],
  urgencia: "MODERADO",
  ubicacionTexto: null,
  numeroPersonas: null,
  flags: { ...FLAGS_VULNERABILIDAD_VACIAS },
  confianza: "ALTA",
  resumen: "",
  fuente: "IA",
};

beforeEach(() => {
  _resetBreaker();
  iaMock.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("orquestador — circuit-breaker", () => {
  it("abre tras 3 fallos consecutivos y deja de llamar a la IA", async () => {
    iaMock.mockRejectedValue(new Error("API caída"));
    for (let i = 0; i < 4; i++) {
      const r = await motorTriage.clasificar(entrada);
      expect(r.fuente).toBe("REGLAS"); // siempre cae a reglas, nunca se pierde
    }
    // La 4ª ya no intenta IA (breaker abierto): solo 3 llamadas.
    expect(iaMock).toHaveBeenCalledTimes(3);
  });

  it("un éxito reinicia el contador de fallos", async () => {
    iaMock
      .mockRejectedValueOnce(new Error("f1"))
      .mockRejectedValueOnce(new Error("f2"))
      .mockResolvedValueOnce(exitoIA)
      .mockRejectedValueOnce(new Error("f3"));
    const fuentes: string[] = [];
    for (let i = 0; i < 4; i++) fuentes.push((await motorTriage.clasificar(entrada)).fuente);
    // El éxito en la 3ª reinició el contador → el breaker nunca abre → las 4 intentan IA.
    expect(iaMock).toHaveBeenCalledTimes(4);
    expect(fuentes).toEqual(["REGLAS", "REGLAS", "IA", "REGLAS"]);
  });

  it("se recupera tras el enfriamiento", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    iaMock.mockRejectedValue(new Error("caída"));
    for (let i = 0; i < 3; i++) await motorTriage.clasificar(entrada); // abre el breaker

    await motorTriage.clasificar(entrada); // dentro del enfriamiento → no llama IA
    expect(iaMock).toHaveBeenCalledTimes(3);

    vi.setSystemTime(61_000); // pasa el enfriamiento (60s)
    iaMock.mockResolvedValueOnce(exitoIA);
    const r = await motorTriage.clasificar(entrada);
    expect(r.fuente).toBe("IA");
    expect(iaMock).toHaveBeenCalledTimes(4);
  });
});
