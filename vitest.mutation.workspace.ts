import { fileURLToPath } from "node:url";
import { defineWorkspace } from "vitest/config";
import { INTEGRACION } from "./vitest.workspace";

// Workspace EXCLUSIVA de Stryker (ver vitest.mutation.config.ts): solo el proyecto "unit".
// El vitest-runner de Stryker corre todo lo que la workspace declara y no sabe filtrar por
// proyecto; los tests de integración abortarían sin BD de test. INTEGRACION se importa de la
// workspace principal para tener una sola fuente de verdad de qué es integración.
export default defineWorkspace([
  {
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    test: {
      name: "unit",
      environment: "node",
      globals: true,
      setupFiles: ["src/test/setup.ts"],
      include: ["src/**/*.test.ts"],
      exclude: [...INTEGRACION, "node_modules/**", "e2e/**"],
      env: { PUENTE_TEST_PROJECT: "unit" },
    },
  },
]);
