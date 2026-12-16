import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RUTAS_PUBLICAS_NO_INDEXABLES } from "@/lib/sitio";

/**
 * Invariante: una ruta declarada "no indexable" debe decirlo también en su propia metadata
 * (`robots: { index: false }`). Sacarla del sitemap no basta: Google la indexa igual si la
 * encuentra por un enlace. Este test hace que olvidarlo rompa el build.
 */
const DIR_PUBLICO = join(process.cwd(), "src", "app", "(public)");

describe("rutas públicas no indexables declaran noindex en su página", () => {
  it.each(RUTAS_PUBLICAS_NO_INDEXABLES.map((r) => [r] as const))("%s", (ruta) => {
    // /ingresar vive fuera de (public) y ya está cubierta por PREFIJOS_NO_RASTREABLES.
    let fuente: string;
    try {
      fuente = readFileSync(join(DIR_PUBLICO, ruta, "page.tsx"), "utf8");
    } catch {
      return;
    }
    expect(fuente).toMatch(/robots:\s*\{\s*index:\s*false/);
  });
});
