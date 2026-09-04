import { describe, it, expect } from "vitest";
import { consentimientoVigente, baseAutorizaPii } from "../consentimiento";

const AHORA = new Date("2026-09-04T12:00:00Z");
const ANTES = new Date("2026-09-01T00:00:00Z");
const DESPUES = new Date("2026-12-01T00:00:00Z");

describe("consentimientoVigente", () => {
  it("vigente: otorgado, no revocado, sin expirar", () => {
    expect(consentimientoVigente({ otorgadoEn: ANTES, revocadoEn: null, expiraEn: DESPUES }, AHORA)).toBe(true);
  });

  it("falla CERRADO si falta el registro o no fue otorgado", () => {
    expect(consentimientoVigente(null, AHORA)).toBe(false);
    expect(consentimientoVigente(undefined, AHORA)).toBe(false);
    expect(consentimientoVigente({ otorgadoEn: null, revocadoEn: null, expiraEn: DESPUES }, AHORA)).toBe(false);
  });

  it("no vigente si fue revocado", () => {
    expect(consentimientoVigente({ otorgadoEn: ANTES, revocadoEn: AHORA, expiraEn: DESPUES }, AHORA)).toBe(false);
  });

  it("no vigente si expiró (incluye el instante exacto de expiración)", () => {
    expect(consentimientoVigente({ otorgadoEn: ANTES, revocadoEn: null, expiraEn: ANTES }, AHORA)).toBe(false);
    expect(consentimientoVigente({ otorgadoEn: ANTES, revocadoEn: null, expiraEn: AHORA }, AHORA)).toBe(false);
  });

  it("sin expiraEn nunca caduca por tiempo", () => {
    expect(consentimientoVigente({ otorgadoEn: ANTES, revocadoEn: null, expiraEn: null }, AHORA)).toBe(true);
  });
});

describe("baseAutorizaPii", () => {
  it("INTERES_VITAL autoriza sin consentimiento (reporte de tercero)", () => {
    expect(baseAutorizaPii("INTERES_VITAL", null, AHORA)).toBe(true);
  });

  it("CONSENTIMIENTO exige consentimiento vigente", () => {
    expect(baseAutorizaPii("CONSENTIMIENTO", { otorgadoEn: ANTES, revocadoEn: null, expiraEn: DESPUES }, AHORA)).toBe(true);
    expect(baseAutorizaPii("CONSENTIMIENTO", { otorgadoEn: ANTES, revocadoEn: AHORA, expiraEn: DESPUES }, AHORA)).toBe(false);
    expect(baseAutorizaPii("CONSENTIMIENTO", null, AHORA)).toBe(false);
  });
});
