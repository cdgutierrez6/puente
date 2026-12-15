// Test de ARQUITECTURA: la regla de dependencia apunta hacia adentro, así que `core/` (reglas de
// negocio) no debería importar de `lib/` (infraestructura: db, env, log, token). Hoy hay deuda: los
// casos de uso importan `prisma` y utilidades de lib/ como valor por defecto. Pagarla toca los
// mismos archivos que las tareas de seguridad, así que se CONGELA con una allowlist:
//   - una violación NUEVA rompe el build (la deuda no puede crecer);
//   - una violación pagada obliga a QUITAR su línea de la allowlist (solo puede decrecer).
// Siguiente fase: composition root (src/server/container.ts) que inyecte lib/ en core/.
import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { RAIZ, aRutaRelativa, leer, listarArchivos } from "../../test/invariantes/repo";

const RAIZ_CORE = join(RAIZ, "src", "core");

/**
 * Deuda congelada: archivo de core/ → especificadores de lib/ que importa hoy.
 * NO AÑADIR ENTRADAS. Solo borrar cuando el import se elimine del código.
 * El plan hablaba de 17; al congelar había 23 (otras tareas de producción añadieron imports a
 * intake, reveal y demo mientras se escribía este test). 23 es el techo, no una meta.
 */
const DEUDA_CORE_A_LIB: Readonly<Record<string, readonly string[]>> = {
  "src/core/coordinacion/servicio.ts": ["../../lib/db"],
  "src/core/demo/datos.ts": ["../../lib/token"],
  "src/core/incidentes/activo.ts": ["../../lib/db"],
  "src/core/intake/servicio.ts": ["../../lib/db", "../../lib/env", "../../lib/modo", "../../lib/token"],
  "src/core/matching/sugerencias.ts": ["../../lib/db"],
  "src/core/organizaciones/aprobacion.ts": ["../../lib/db"],
  "src/core/organizaciones/permisos.ts": ["../../lib/db"],
  "src/core/organizaciones/registro.ts": ["../../lib/db", "../../lib/password"],
  "src/core/privacy/purga.ts": ["../../lib/db"],
  "src/core/privacy/reveal.ts": ["../../lib/db", "../../lib/log"],
  "src/core/relay/seguimiento.ts": ["../../lib/db", "../../lib/token"],
  "src/core/relay/servicio.ts": ["../../lib/db", "../../lib/log"],
  "src/core/triage/ia.ts": ["../../lib/env"],
  "src/core/triage/orquestador.ts": ["../../lib/env"],
  "src/core/zones/computo.ts": ["../../lib/db"],
  "src/core/zones/mapa.ts": ["../../lib/db"],
};

/** Cubre `from "x"`, `import "x"`, `import("x")`, `require("x")` y `export … from "x"`, también multilínea. */
const ESPECIFICADOR = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']/g;

/** Un import de infraestructura: alias `@/lib…` o cualquier ruta que pase por un directorio `lib`. */
const esImportDeLib = (especificador: string): boolean =>
  /^@\/lib(\/|$)/.test(especificador) || /(^|\/)lib(\/|$)/.test(especificador);

/** Quita comentarios para no contar imports citados en la documentación de un archivo. */
const sinComentarios = (fuente: string): string => fuente.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

function importsDeLib(fuente: string): string[] {
  return [...sinComentarios(fuente).matchAll(ESPECIFICADOR)].map((m) => m[1]).filter(esImportDeLib);
}

function violacionesActuales(): Record<string, string[]> {
  const archivos = listarArchivos(RAIZ_CORE, (r) => /\.tsx?$/.test(r) && !/(^|[\\/])__tests__[\\/]/.test(r) && !/\.test\.tsx?$/.test(r));
  const salida: Record<string, string[]> = {};
  for (const archivo of archivos) {
    const imports = [...new Set(importsDeLib(leer(archivo)))].sort();
    if (imports.length > 0) salida[aRutaRelativa(archivo)] = imports;
  }
  return salida;
}

describe("detector de imports core → lib (el detector mismo)", () => {
  it("detecta relativos, alias, multilínea, dinámicos, require y re-exports", () => {
    const fuente = `
      import { a } from "../../lib/db";
      import b from '@/lib/env';
      import {
        c,
      } from "../lib/token";
      const d = await import("../../lib/log");
      const e = require("../../lib/password");
      export { f } from "../../lib/db";
    `;
    expect(importsDeLib(fuente).sort()).toEqual(
      ["../../lib/db", "../../lib/db", "../../lib/log", "../../lib/password", "../lib/token", "@/lib/env"].sort(),
    );
  });

  it("ignora imports hacia dentro (domain, paquetes, core) y falsos amigos como 'library'", () => {
    const fuente = `
      import { x } from "../domain/tipos";
      import { PrismaClient } from "@prisma/client";
      import y from "./library/algo";
      import z from "../../core/relay/contract";
    `;
    expect(importsDeLib(fuente)).toEqual([]);
  });

  it("no cuenta imports que solo aparecen en comentarios", () => {
    const fuente = `// import x from "../../lib/db"\n/* import y from "@/lib/env" */\nimport ok from "./a";`;
    expect(importsDeLib(fuente)).toEqual([]);
  });
});

describe("core/ no depende de lib/ (allowlist congelada y decreciente)", () => {
  const actuales = violacionesActuales();

  it("el escaneo ve código de core/ (el test no es vacuo)", () => {
    expect(listarArchivos(RAIZ_CORE, (r) => r.endsWith(".ts")).length).toBeGreaterThan(20);
    expect(Object.keys(actuales).length).toBeGreaterThan(0);
  });

  it("no hay violaciones NUEVAS: archivo o import fuera de la allowlist", () => {
    const nuevas: string[] = [];
    for (const [archivo, imports] of Object.entries(actuales)) {
      const permitidos = DEUDA_CORE_A_LIB[archivo] ?? [];
      for (const imp of imports) if (!permitidos.includes(imp)) nuevas.push(`${archivo} → ${imp}`);
    }
    // Si falla: no importes lib/ desde core/. Recibe la dependencia por parámetro (DI), como hacen
    // los servicios con PrismaClient; no amplíes la allowlist.
    expect(nuevas).toEqual([]);
  });

  it("la allowlist no tiene entradas OBSOLETAS: lo pagado se borra de ella", () => {
    const obsoletas: string[] = [];
    for (const [archivo, permitidos] of Object.entries(DEUDA_CORE_A_LIB)) {
      const vigentes = actuales[archivo] ?? [];
      for (const imp of permitidos) if (!vigentes.includes(imp)) obsoletas.push(`${archivo} → ${imp}`);
    }
    expect(obsoletas).toEqual([]);
  });

  it("la deuda congelada no supera los 23 imports en 16 archivos (cifra de referencia: solo baja)", () => {
    const total = Object.values(DEUDA_CORE_A_LIB).reduce((n, l) => n + l.length, 0);
    expect(total).toBeLessThanOrEqual(23);
    expect(Object.keys(DEUDA_CORE_A_LIB).length).toBeLessThanOrEqual(16);
  });
});
