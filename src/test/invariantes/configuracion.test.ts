// Invariantes de CONFIGURACIÓN y de higiene del repositorio. Cada uno nace de un riesgo real:
// una clave sin documentar rompe el despliegue de quien clona; una contraseña fija en el repo es
// una credencial pública; `db push` en un pipeline puede destruir datos sin dejar migración.
import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { validarEnv } from "../../lib/env";
import { RAIZ, aRutaRelativa, leer, listarArchivos } from "./repo";

/** Claves de la config validada en src/lib/env.ts (las que declara el objeto zod, 4 espacios). */
function clavesDelEsquema(): string[] {
  const fuente = leer(join(RAIZ, "src/lib/env.ts"));
  const bloque = fuente.slice(fuente.indexOf("z\n  .object({"), fuente.indexOf(".superRefine"));
  return [...bloque.matchAll(/^ {4}([A-Z][A-Z0-9_]+):/gm)].map((m) => m[1]);
}

/** Claves definidas en .env.example (`CLAVE=` o `CLAVE="..."`; las líneas comentadas no cuentan). */
function clavesYValoresDeEnvExample(): Record<string, string> {
  const salida: Record<string, string> = {};
  for (const linea of leer(join(RAIZ, ".env.example")).split(/\r?\n/)) {
    const m = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(linea);
    if (m) salida[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
  }
  return salida;
}

// Claves del esquema que NO se documentan en .env.example porque no las configura el operador:
// NODE_ENV lo fija el runtime (next dev/build/start).
const CLAVES_DE_RUNTIME = new Set(["NODE_ENV"]);

describe(".env.example", () => {
  it("el extractor del esquema funciona (si esto falla, el parser quedó obsoleto, no el .env)", () => {
    const claves = clavesDelEsquema();
    expect(claves).toEqual(expect.arrayContaining(["PUENTE_MODO", "DATABASE_URL", "DIRECT_URL", "CRON_SECRET", "PII_ENC_KEYS"]));
    expect(claves.length).toBeGreaterThan(12);
  });

  it("documenta TODAS las claves que exige o admite el esquema de env", () => {
    const documentadas = new Set(Object.keys(clavesYValoresDeEnvExample()));
    const faltantes = clavesDelEsquema().filter((c) => !CLAVES_DE_RUNTIME.has(c) && !documentadas.has(c));
    expect(faltantes).toEqual([]);
  });

  it("documenta DATABASE_URL_TEST, que lee la guarda de tests (src/test/setup.ts)", () => {
    expect(Object.keys(clavesYValoresDeEnvExample())).toContain("DATABASE_URL_TEST");
  });

  it("copiado tal cual es una configuración VÁLIDA en modo demo (el ejemplo no miente)", () => {
    expect(() => validarEnv({ ...clavesYValoresDeEnvExample(), NODE_ENV: "development" })).not.toThrow();
  });

  it("no trae secretos reales: las claves sensibles van vacías o con valor inofensivo", () => {
    const valores = clavesYValoresDeEnvExample();
    for (const clave of ["AUTH_SECRET", "CRON_SECRET", "PII_ENC_KEYS", "ANTHROPIC_API_KEY", "DEMO_COORD_PASSWORD"]) {
      expect(valores[clave], clave).toBe("");
    }
  });
});

describe("secretos fijos en el repositorio", () => {
  // Armado por partes a propósito: escribirlo entero haría que este archivo se detectara a sí mismo.
  const CONTRASENA_DEMO_HISTORICA = ["puente", "demo", "2026"].join("-");
  const EXTENSIONES = /\.(ts|tsx|js|mjs|cjs|json|md|mdx|yml|yaml|sql|env|example|txt|css|html|prisma)$/;

  it("la contraseña demo histórica no aparece en ningún archivo versionable", () => {
    const apariciones = listarArchivos(RAIZ, (ruta) => EXTENSIONES.test(ruta) && !ruta.endsWith("package-lock.json"))
      .filter((ruta) => leer(ruta).includes(CONTRASENA_DEMO_HISTORICA))
      .map(aRutaRelativa);
    expect(apariciones).toEqual([]);
  });
});

describe("`prisma db push` fuera de CI y despliegue", () => {
  // db push sincroniza el schema SIN migración ni historial: en un pipeline puede borrar columnas.
  // Las migraciones van por `prisma migrate deploy` (job protegido). El script npm `db:push`
  // existe solo para desarrollo local y se tolera ÚNICAMENTE con ese nombre.
  const DB_PUSH = /prisma\s+db\s+push|\bdb[ :]push\b/i;

  const rutasDeDespliegue = (): string[] => [
    ...listarArchivos(join(RAIZ, ".github")),
    ...listarArchivos(join(RAIZ, "scripts")),
    ...listarArchivos(join(RAIZ, ".husky")),
    ...listarArchivos(RAIZ, (r) => /(^|[\\/])(Dockerfile[^\\/]*|docker-compose[^\\/]*\.ya?ml|vercel\.json)$/.test(r)).filter(
      (r) => !r.includes("node_modules"),
    ),
  ];

  it("hay workflows que revisar (el test no es vacuo)", () => {
    expect(listarArchivos(join(RAIZ, ".github", "workflows")).length).toBeGreaterThan(0);
  });

  it("ningún workflow, script, Dockerfile, compose ni vercel.json lo invoca", () => {
    const infractores = rutasDeDespliegue().filter((r) => DB_PUSH.test(leer(r))).map(aRutaRelativa);
    expect(infractores).toEqual([]);
  });

  it("ningún script de package.json (salvo el propio `db:push` de desarrollo) lo invoca", () => {
    const { scripts } = JSON.parse(leer(join(RAIZ, "package.json"))) as { scripts: Record<string, string> };
    const infractores = Object.entries(scripts)
      .filter(([nombre, comando]) => nombre !== "db:push" && DB_PUSH.test(comando))
      .map(([nombre]) => nombre);
    expect(infractores).toEqual([]);
  });

  it("el build de Vercel no migra ni empuja el schema", () => {
    const { scripts } = JSON.parse(leer(join(RAIZ, "package.json"))) as { scripts: Record<string, string> };
    expect(scripts["vercel-build"]).not.toMatch(/migrate|db\s+push/);
    expect(scripts.postinstall).not.toMatch(/migrate|db\s+push/);
  });
});
