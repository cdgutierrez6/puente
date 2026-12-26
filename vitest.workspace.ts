import { fileURLToPath } from "node:url";
import { defineWorkspace } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

/**
 * Tests que tocan Postgres pero no llevan el sufijo `.integration.test.ts`. Renombrarlos no es
 * necesario: se listan aquí y `src/test/proyectos.test.ts` impide que otro test con
 * `new PrismaClient()` quede en el proyecto unit sin declararse.
 */
export const INTEGRACION_SIN_SUFIJO = ["src/core/organizaciones/__tests__/aprobacion.test.ts"];

export const INTEGRACION = ["src/**/*.integration.test.ts", ...INTEGRACION_SIN_SUFIJO];

// Vitest 2.x: las opciones de vitest.config.ts (salvo coverage, que es global) no se heredan en
// los proyectos, por eso `comun` y `alias` se repiten explícitamente en cada uno.
const comun = {
  environment: "node" as const,
  globals: true,
  setupFiles: ["src/test/setup.ts"],
};

export default defineWorkspace([
  {
    resolve: { alias },
    test: {
      ...comun,
      name: "unit",
      include: ["src/**/*.test.ts", "scripts/geo/**/*.test.ts", "scripts/*.test.ts", "scripts/demo-video/tests/*.test.mjs"],
      exclude: [...INTEGRACION, "node_modules/**", "e2e/**"],
      env: { PUENTE_TEST_PROJECT: "unit" },
    },
  },
  {
    resolve: { alias },
    test: {
      ...comun,
      name: "integration",
      include: INTEGRACION,
      // Los archivos comparten una sola BD: en paralelo se pisan (FK en afterAll, conteos globales).
      // En Vitest 2.x `fileParallelism` solo se respeta en el config raíz (no por proyecto), así
      // que la serialización se garantiza con un único fork: todos los archivos corren uno tras otro.
      pool: "forks",
      poolOptions: { forks: { singleFork: true } },
      // Los hooks hacen varias escrituras a Postgres.
      testTimeout: 20_000,
      hookTimeout: 30_000,
      env: { PUENTE_TEST_PROJECT: "integration" },
    },
  },
]);
