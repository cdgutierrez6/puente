import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

/**
 * Invariante Do-No-Harm: fuera de Colombia el 123 NO es el numero local. Por eso el 123 no se
 * escribe a mano en cualquier parte: el shell, la banda de seguridad y el aviso DEMO lo resuelven
 * por pais (src/content/emergencia).
 *
 * Esta lista es CERRADA. Cada entrada es un flujo que, por construccion, solo existe para quien
 * esta en Colombia. Si necesitas un `tel:123` nuevo y tu flujo no es uno de esos, usa el numero
 * resuelto; si de verdad es Colombia-only, anadelo aqui CON su razon y que lo revise quien aprueba.
 */
const PERMITIDOS: Record<string, string> = {
  "app/(public)/demo/page.tsx": "pagina de la demo: los casos de ejemplo son de Colombia",
  "app/(public)/demo/panel/page.tsx": "guia de la demo del panel: Colombia",
  "app/error.tsx": "pagina de error estatica, sin pais; el producto opera solo en Colombia",
  "app/global-error.tsx": "ultimo recurso sin layout ni hooks; Colombia",
  "app/not-found.tsx": "404 estatico, sin pais; Colombia",
  "app/seguimiento/[token]/page.tsx": "seguimiento de un Caso ya creado, y solo se crean en Colombia",
  "components/solicitar/Confirmacion.tsx": "confirmacion de un Caso creado: Colombia",
};

const RAIZ = join(process.cwd(), "src");
function fuentes(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "__tests__" ? [] : fuentes(p);
    return /\.(ts|tsx)$/.test(n) ? [p] : [];
  });
}

/** Archivos con un `tel:123` en CODIGO (las lineas de comentario no cuentan). */
function conTel123(): string[] {
  return fuentes(RAIZ)
    .filter((f) =>
      readFileSync(f, "utf8")
        .split(/\r?\n/)
        .some((l) => /tel:123/.test(l) && !/^\s*(\*|\/\/|\/\*)/.test(l)),
    )
    .map((f) => relative(RAIZ, f).split(sep).join("/"))
    .sort();
}

describe("tel:123 escrito a mano: lista cerrada", () => {
  it("solo aparece en los flujos Colombia-only declarados", () => {
    expect(conTel123()).toEqual(Object.keys(PERMITIDOS).sort());
  });

  it("la banda de seguridad y la barra v2 NO lo escriben a mano (usan el numero resuelto)", () => {
    const hallados = conTel123();
    expect(hallados).not.toContain("components/SafetyBanner.tsx");
    expect(hallados).not.toContain("components/shell-v2/BarraEmergencia.tsx");
    expect(hallados).not.toContain("components/shell-v2/BarraInferior.tsx");
    expect(hallados).not.toContain("components/DemoBanner.tsx");
  });
});
