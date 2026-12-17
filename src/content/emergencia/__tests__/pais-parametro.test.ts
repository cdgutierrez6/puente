import { describe, expect, it } from "vitest";
import { PAIS_NO_ENCONTRADO_PARAM, numeroPrincipalParaMostrar, paisDeParametro, resolverNumerosEmergencia } from "..";

const numeroPara = (valor: Parameters<typeof paisDeParametro>[0]) => numeroPrincipalParaMostrar(resolverNumerosEmergencia(paisDeParametro(valor)));

/**
 * Contrato único de `?pais=` para /sos, /solicitar y el shell. Cambios frente a la función que
 * vivía en components/sos/compartir.ts: "", "<script>" y "1a" (presentes pero ilegibles) antes
 * daban Colombia/123 en /sos; ahora dan XX/112. Ausente y vacío ("?pais=") son Colombia: el vacío no
 * expresa ninguna intención (decisión del 2026-12-16, ver ADR-0008).
 */
describe("paisDeParametro: tabla de casos", () => {
  it.each<[string, Parameters<typeof paisDeParametro>[0], string, string]>([
    ["ausente (undefined)", undefined, "CO", "123"],
    ["ausente (null)", null, "CO", "123"],
    ["vacío (?pais=): cuenta como ausente, no expresa intención", "", "CO", "123"],
    ["CO", "CO", "CO", "123"],
    ["co en minúscula", "co", "CO", "123"],
    ["COL (alias ISO3)", "COL", "CO", "123"],
    ["col (alias ISO3 en minúscula)", "col", "CO", "123"],
    ["MX", "MX", "MX", "MX"],
    ["mx en minúscula", "mx", "MX", "MX"],
    ["'mx ' con espacio", "mx ", "XX", "112"],
    ["' MX' con espacio", " MX", "XX", "112"],
    ["ZZ (no registrado)", "ZZ", "ZZ", "112"],
    ["MEX (ISO3 sin alias)", "MEX", "XX", "112"],
    ["México", "México", "XX", "112"],
    ["dígitos", "1a", "XX", "112"],
    ["caracteres raros", "<script>", "XX", "112"],
    ["inyección con comillas", "C'O", "XX", "112"],
    ["lista: manda el primero", ["mx", "CO"], "MX", "MX"],
    ["lista vacía", [], "XX", "112"],
    ["lista cuyo primero es ilegible", ["??", "CO"], "XX", "112"],
    ["solo un espacio", " ", "XX", "112"],
    ["nombre de propiedad de Object.prototype", "constructor", "XX", "112"],
  ])("%s", (_nombre, entrada, pais, numero) => {
    expect(paisDeParametro(entrada)).toBe(pais);
    // "MX" como número esperado significa "el que dice el registro", sin fijar aquí un dato de otro módulo.
    const esperado = numero === "MX" ? numeroPrincipalParaMostrar(resolverNumerosEmergencia("MX")) : numero;
    expect(numeroPara(entrada)).toBe(esperado);
  });

  it("INVARIANTE: ningún valor presente distinto de CO/COL ofrece el 123", () => {
    for (const valor of [" ", "ZZ", "XX", "MEX", "México", " co", "co ", "C0", "<script>", "1a", "123", "%43%4F"]) {
      expect(numeroPara(valor), JSON.stringify(valor)).not.toBe("123");
    }
  });

  it("PAIS_NO_ENCONTRADO_PARAM resuelve como 'sin certeza' (112 y 911)", () => {
    expect(resolverNumerosEmergencia(PAIS_NO_ENCONTRADO_PARAM).estado).toBe("sin-certeza");
  });
});
