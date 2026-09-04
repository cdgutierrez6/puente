import { describe, it, expect } from "vitest";
import { evaluarVigencia, type ContextoVigencia } from "../vigencia";

const AHORA = new Date("2026-09-04T12:00:00Z");
const base: ContextoVigencia = {
  reclamoEstado: "ACTIVO",
  orgNivel: "BASICA",
  esPrivilegiado: false,
  piiPurgadoEn: null,
  base: "CONSENTIMIENTO",
  consent: { otorgadoEn: new Date("2026-09-01T00:00:00Z"), revocadoEn: null, expiraEn: null },
  sessionExpiraEn: null,
};

describe("evaluarVigencia (fail-closed, recalculado)", () => {
  it("vigente en el caso feliz", () => {
    expect(evaluarVigencia(base, AHORA)).toEqual({ vigente: true });
  });

  it("reclamo no ACTIVO → RECLAMO_INACTIVO (do-no-harm primero)", () => {
    expect(evaluarVigencia({ ...base, reclamoEstado: "LIBERADO" }, AHORA)).toMatchObject({
      vigente: false,
      motivo: "RECLAMO_INACTIVO",
    });
  });

  it("org NO_VERIFICADA → ORG_NO_APROBADA", () => {
    expect(evaluarVigencia({ ...base, orgNivel: "NO_VERIFICADA" }, AHORA)).toMatchObject({
      vigente: false,
      motivo: "ORG_NO_APROBADA",
    });
  });

  it("sin org y NO privilegiado → ORG_NO_APROBADA", () => {
    expect(evaluarVigencia({ ...base, orgNivel: null, esPrivilegiado: false }, AHORA)).toMatchObject({
      vigente: false,
      motivo: "ORG_NO_APROBADA",
    });
  });

  it("sin org pero privilegiado → vigente", () => {
    expect(evaluarVigencia({ ...base, orgNivel: null, esPrivilegiado: true }, AHORA)).toEqual({ vigente: true });
  });

  it("PII purgada → PII_PURGADA", () => {
    expect(evaluarVigencia({ ...base, piiPurgadoEn: AHORA }, AHORA)).toMatchObject({
      vigente: false,
      motivo: "PII_PURGADA",
    });
  });

  it("consentimiento revocado → CONSENTIMIENTO_RETIRADO", () => {
    expect(
      evaluarVigencia({ ...base, consent: { otorgadoEn: new Date("2026-09-01"), revocadoEn: AHORA, expiraEn: null } }, AHORA),
    ).toMatchObject({ vigente: false, motivo: "CONSENTIMIENTO_RETIRADO" });
  });

  it("INTERES_VITAL (tercero) no depende de consentimiento → vigente", () => {
    expect(evaluarVigencia({ ...base, base: "INTERES_VITAL", consent: null }, AHORA)).toEqual({ vigente: true });
  });

  it("sesión expirada → SESION_EXPIRADA", () => {
    expect(evaluarVigencia({ ...base, sessionExpiraEn: new Date(AHORA.getTime() - 1000) }, AHORA)).toMatchObject({
      vigente: false,
      motivo: "SESION_EXPIRADA",
    });
  });
});
