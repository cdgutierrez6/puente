import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

/**
 * "Saltar al contenido" vive en el layout raiz (antes del aviso DEMO, para que sea lo PRIMERO que
 * recibe el foco) y apunta a `#contenido`. Si un `<main>` no declara ese id, en esa pagina el
 * enlace no lleva a ningun sitio (WCAG 2.4.1). Esto lo convierte en build roja, no en nota.
 *
 * Excepcion unica: global-error.tsx renderiza su propio <html> y NO hereda el layout raiz, asi que
 * ahi no existe el enlace.
 */
const RAIZ = join(process.cwd(), "src", "app");
const SIN_LAYOUT_RAIZ = new Set(["global-error.tsx"]);

function tsx(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "__tests__" ? [] : tsx(p);
    return n.endsWith(".tsx") ? [p] : [];
  });
}

describe("todo <main> de src/app es el destino de 'Saltar al contenido'", () => {
  const archivos = tsx(RAIZ);

  it("recorre un numero razonable de archivos (el test no puede pasar por no mirar nada)", () => {
    expect(archivos.length).toBeGreaterThan(20);
  });

  it("cada <main> declara id=\"contenido\"", () => {
    const sinAncla: string[] = [];
    for (const f of archivos) {
      const rel = relative(RAIZ, f).split(sep).join("/");
      if (SIN_LAYOUT_RAIZ.has(rel)) continue;
      for (const m of readFileSync(f, "utf8").matchAll(/<main\b[^>]*>/g)) {
        if (!/id=["']contenido["']/.test(m[0])) sinAncla.push(`${rel}: ${m[0].slice(0, 70)}`);
      }
    }
    expect(sinAncla).toEqual([]);
  });
});
