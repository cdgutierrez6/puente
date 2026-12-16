import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Los proyectos unit/integration viven en vitest.workspace.ts. Aquí solo lo que es GLOBAL a la
// corrida: alias (para correr sin workspace) y cobertura.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "html", "lcov"],
      reportsDirectory: "coverage",
      // Cobertura de la lógica de SERVIDOR (core, lib, rutas API, proxy). Páginas, componentes y
      // contenido de src/app y src/components se verifican con Playwright + axe (E2E), que v8 no
      // mide aquí; incluirlos daría un % global engañoso (0 % de UI diluye lo que sí es medible).
      include: ["src/core/**/*.ts", "src/lib/**/*.ts", "src/app/api/**/*.ts", "src/proxy.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/__tests__/**",
        "src/**/*.d.ts",
        // Solo tipos e interfaces: no genera código, v8 lo reporta como 0 % y arrastra el umbral.
        "src/core/privacy/contract.ts",
      ],
      thresholds: {
        lines: 70,
        branches: 60,
        "src/core/privacy/**": { lines: 90, branches: 80 },
        "src/core/relay/**": { lines: 90, branches: 80 },
      },
    },
  },
});
