import { describe, expect, it } from "vitest";
import { SIGLAS_VOZ } from "../lib/config.mjs";
import { normalizarParaVoz } from "../lib/siglas.mjs";
import { dividirEnBloques } from "../lib/subtitulos.mjs";

describe("normalizarParaVoz", () => {
  it("deletrea AGPL para la voz", () => {
    expect(normalizarParaVoz("La licencia es AGPL y es abierta.")).toBe("La licencia es A G P L y es abierta.");
  });

  it("AGPL-3.0 gana a AGPL (la más larga primero)", () => {
    expect(normalizarParaVoz("Licencia AGPL-3.0.")).toBe("Licencia A G P L tres punto cero.");
  });

  it("solo palabras completas y distingue mayúsculas", () => {
    expect(normalizarParaVoz("AGPLx 1230 sos")).toBe("AGPLx 1230 sos");
    expect(normalizarParaVoz("Pulsa SOS")).toBe("Pulsa ese o ese");
  });

  it("lee el número de emergencias dígito a dígito, no como cantidad", () => {
    expect(normalizarParaVoz("Llama al 123.")).toBe("Llama al uno dos tres.");
  });

  it("no toca cifras con separador de miles o decimales (la voz diría una cifra errónea)", () => {
    for (const t of ["Cuesta 123.000 pesos", "Son $1.123 al mes", "Mide 144,5 metros", "Suma 3123,45", "Total 1.123"]) {
      expect(normalizarParaVoz(t), t).toBe(t);
    }
  });

  it("el punto o la coma de cierre de oración no impiden leer el número", () => {
    expect(normalizarParaVoz("Llama al 123.")).toBe("Llama al uno dos tres.");
    expect(normalizarParaVoz("Llama al 123, es gratis")).toBe("Llama al uno dos tres, es gratis");
    expect(normalizarParaVoz("Llama al 123. Luego al 144.")).toBe("Llama al uno dos tres. Luego al uno cuatro cuatro.");
  });

  it("acepta una tabla propia (no depende del global)", () => {
    expect(normalizarParaVoz("Hola QR", { QR: "cu erre" })).toBe("Hola cu erre");
  });

  it("los subtítulos conservan el texto original: la normalización es solo de la voz", () => {
    const texto = "Código abierto AGPL.";
    expect(dividirEnBloques(texto).flat().join(" ")).toBe(texto);
    expect(normalizarParaVoz(texto)).not.toBe(texto);
  });

  it("toda clave de la tabla produce una lectura distinta de la clave", () => {
    for (const [sigla, lectura] of Object.entries(SIGLAS_VOZ)) expect(lectura).not.toBe(sigla);
  });
});
