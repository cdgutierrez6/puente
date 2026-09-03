import { describe, it, expect } from "vitest";
import { UMBRAL_K_ANONIMATO } from "../contract";
import { K_ANONIMATO } from "../mapa";
import { UMBRAL_SMALL_CELL } from "../computo";

/**
 * El piso de k-anonimato tiene UNA fuente de verdad (contract). Este test falla si el mapa o
 * el índice divergen — impide que alguien baje el umbral en un solo sitio (REGLA #9).
 */
describe("piso k-anonimato — fuente única", () => {
  it("mapa e índice comparten el mismo umbral que el contrato", () => {
    expect(K_ANONIMATO).toBe(UMBRAL_K_ANONIMATO);
    expect(UMBRAL_SMALL_CELL).toBe(UMBRAL_K_ANONIMATO);
  });
});
