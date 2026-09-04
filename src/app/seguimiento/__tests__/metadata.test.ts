import { describe, it, expect } from "vitest";
import { metadata } from "../[token]/page";

/**
 * La página de seguimiento expone un token de la víctima en su URL. Quitar el noindex filtraría el
 * enlace a buscadores; quitar el no-referrer lo filtraría por cabecera Referer a terceros. Ambos
 * son fuga de la credencial → invariante frágil convertido en test (REGLA #9).
 */
describe("página de seguimiento — invariantes de la superficie pública", () => {
  it("es noindex (robots index:false, follow:false)", () => {
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });
  it("no filtra el token por Referer (referrer: no-referrer)", () => {
    expect(metadata.referrer).toBe("no-referrer");
  });
});
