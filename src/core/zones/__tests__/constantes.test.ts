import { readFileSync } from "node:fs";
import { join } from "node:path";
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

/**
 * Los tests de arriba comparan constantes ENTRE SÍ: con un `UMBRAL_K_ANONIMATO = 1` seguirían en
 * verde (todo coincide en 1) y el mapa público dejaría de proteger a nadie. Este bloque ancla el
 * VALOR: bajar k es una decisión de privacidad (Ley 1581), no un refactor, y debe costar editar
 * este test a propósito, con revisión.
 */
describe("piso k-anonimato — valor literal inmutable", () => {
  it("k es exactamente 5 (nunca menos de 5)", () => {
    expect(UMBRAL_K_ANONIMATO).toBeGreaterThanOrEqual(5);
    expect(UMBRAL_K_ANONIMATO).toBe(5);
  });

  it("el mapa y el small-cell del índice heredan el valor literal, no una copia", () => {
    expect(K_ANONIMATO).toBe(5);
    expect(UMBRAL_SMALL_CELL).toBe(5);
  });

  it("k cuenta casos VIGENTES (no vencidos): el SQL del índice excluye caducaEn < now()", () => {
    // Si se cuentan casos vencidos, una zona podría superar k con personas cuyo dato ya debió
    // purgarse, o k inflado ocultaría que hoy hay menos de 5 personas reales. Se verifica sobre el
    // texto de la consulta porque la ejecución real la cubre computo.integration.test.ts.
    const fuente = readFileSync(join(__dirname, "..", "computo.ts"), "utf8");
    expect(fuente).toMatch(/caducaEn"\s+IS NULL OR c\."caducaEn"\s*>=\s*now\(\)/);
  });
});
