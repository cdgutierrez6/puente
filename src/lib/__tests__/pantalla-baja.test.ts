import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONSULTA_BARRA_COMPACTA, CONSULTA_PANTALLA_BAJA } from "../pantalla-baja";

const css = readFileSync("src/app/globals.css", "utf8");

describe("corte de pantalla baja", () => {
  it("la variante `bajo:` y el scroll-padding usan la misma consulta que el JS", () => {
    expect(css).toContain(`@custom-variant bajo (@media ${CONSULTA_PANTALLA_BAJA});`);
    expect(css).toContain(`@custom-variant bajo-ancho (@media ${CONSULTA_BARRA_COMPACTA});`);
    expect(css).toContain(`@media ${CONSULTA_BARRA_COMPACTA} {`);
    expect(css.match(/max-height: \d+px/g)?.every((c) => CONSULTA_PANTALLA_BAJA === `(${c})`)).toBe(true);
  });
});
