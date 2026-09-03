import { describe, it, expect } from "vitest";
import { solicitudSchema } from "../schema";

const base = {
  texto: "Necesitamos agua",
  codMpio: "66001",
  viaIntake: "TERCERO" as const,
};

describe("solicitudSchema — validación de borde", () => {
  it("AUTO_REPORTE exige consentimiento true", () => {
    const r = solicitudSchema.safeParse({ ...base, viaIntake: "AUTO_REPORTE", consentimiento: false });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.some((i) => i.path.includes("consentimiento"))).toBe(true);
  });

  it("AUTO_REPORTE con consentimiento pasa", () => {
    expect(
      solicitudSchema.safeParse({ ...base, viaIntake: "AUTO_REPORTE", consentimiento: true }).success,
    ).toBe(true);
  });

  it("lat sin lng falla", () => {
    const r = solicitudSchema.safeParse({ ...base, latExacta: 4.8 });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.some((i) => i.path.includes("latExacta"))).toBe(true);
  });

  it("codMpio no-5-dígitos falla; 5 dígitos pasa", () => {
    expect(solicitudSchema.safeParse({ ...base, codMpio: "5001" }).success).toBe(false);
    expect(solicitudSchema.safeParse({ ...base, codMpio: "ABCDE" }).success).toBe(false);
    expect(solicitudSchema.safeParse({ ...base, codMpio: "05001" }).success).toBe(true);
  });

  it("texto que queda <3 tras trim falla", () => {
    expect(solicitudSchema.safeParse({ ...base, texto: "  a  " }).success).toBe(false);
  });

  it("canal ausente → default WEB", () => {
    const r = solicitudSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.canal).toBe("WEB");
  });
});
