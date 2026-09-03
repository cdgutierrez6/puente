import { describe, it, expect, beforeEach } from "vitest";
import { motorTriage, _resetBreaker } from "../orquestador";

/**
 * En el entorno de test NO hay ANTHROPIC_API_KEY (ver src/test/setup.ts) → el orquestador
 * debe caer al fallback por reglas y SIEMPRE devolver un resultado. Garantiza "nunca se cae
 * el intake" sin depender de la red.
 */
describe("motorTriage (orquestador) sin API de IA", () => {
  beforeEach(() => _resetBreaker());

  it("clasifica vía reglas cuando no hay API disponible", async () => {
    const r = await motorTriage.clasificar({
      texto: "Estamos atrapados, necesitamos ayuda",
      canal: "WEB",
    });
    expect(r.fuente).toBe("REGLAS");
    expect(r.categoriaPrimaria).toBe("RESCATE_BUSQUEDA");
  });

  it("nunca deja caer una solicitud (devuelve resultado incluso con texto pobre)", async () => {
    const r = await motorTriage.clasificar({ texto: "hola", canal: "SMS" });
    expect(r).toBeTruthy();
    expect(r.fuente).toBe("REGLAS");
  });
});
