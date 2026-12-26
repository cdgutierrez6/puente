import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Todo enlace a un archivo del repo (`urlEnRepo("ruta")` / alias `enRepo("ruta")`) debe apuntar a algo
 * que EXISTE en el árbol de trabajo: si se renombra o no se versiona, el enlace público da 404.
 * Ojo: esto prueba el árbol local, no la rama por defecto; un archivo nuevo sigue dando 404 en
 * GitHub hasta fusionar (D3), pero nunca queda un enlace a un archivo que ya no existe.
 */
const RAIZ = process.cwd();
function archivos(dir: string, acc: string[] = []): string[] {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) {
      if (nombre !== "__tests__") archivos(ruta, acc);
    } else if (/\.(ts|tsx)$/.test(nombre) && !/\.test\./.test(nombre)) acc.push(ruta);
  }
  return acc;
}

const LLAMADAS = /\b(?:urlEnRepo|enRepo)\(\s*["'`]([^"'`$]+)["'`]\s*\)/g;
const rutas = archivos(join(RAIZ, "src")).flatMap((f) =>
  [...readFileSync(f, "utf8").matchAll(LLAMADAS)].map((m) => ({ origen: f, ruta: m[1] })),
);

describe("enlaces a archivos del repo", () => {
  it("el escáner encuentra los enlaces conocidos (si no, el test no vigila nada)", () => {
    expect(rutas.map((r) => r.ruta)).toEqual(expect.arrayContaining(["data/fondos.csv", "LICENSE"]));
  });
  it.each(rutas.map((r) => [r.ruta, r.origen] as const))("%s existe en el árbol de trabajo", (ruta) => {
    const [archivo, ancla] = ruta.split("#");
    expect(existsSync(join(RAIZ, archivo)), `${archivo} no existe: el enlace público daría 404`).toBe(true);
    if (ancla) {
      // GitHub forma el ancla con el título en minúsculas y guiones: si cambia el título, el salto se pierde.
      const anclas = [...readFileSync(join(RAIZ, archivo), "utf8").matchAll(/^#{1,6}\s+(.+?)\s*$/gm)].map((m) =>
        m[1].toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s/g, "-"),
      );
      expect(anclas).toContain(ancla);
    }
  });
});
