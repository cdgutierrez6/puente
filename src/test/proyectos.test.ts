// Protege la separación unit/integration: un test unitario que abre PrismaClient real correría sin
// guarda de BD (el proyecto unit usa una URL inerte) y fallaría de forma confusa. Lo frágil se
// prueba, no se comenta.
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { INTEGRACION_SIN_SUFIJO } from "../../vitest.workspace";

const RAIZ = join(__dirname, "..", "..");

function archivosDeTest(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivosDeTest(ruta);
    return /\.test\.tsx?$/.test(nombre) ? [ruta] : [];
  });
}

describe("separación de proyectos de vitest", () => {
  const sinSufijo = INTEGRACION_SIN_SUFIJO;

  it("todo test que instancia un PrismaClient real está en el proyecto integration", () => {
    const infractores = archivosDeTest(join(RAIZ, "src"))
      .filter((f) => !f.endsWith("proyectos.test.ts"))
      .filter((f) => /new PrismaClient\(/.test(readFileSync(f, "utf8")))
      .map((f) => relative(RAIZ, f).replaceAll("\\", "/"))
      .filter((f) => !f.endsWith(".integration.test.ts") && !sinSufijo.includes(f));
    expect(infractores).toEqual([]);
  });

  it("los archivos listados sin sufijo existen (no quedan entradas muertas)", () => {
    for (const ruta of sinSufijo) expect(() => statSync(join(RAIZ, ruta))).not.toThrow();
  });
});
