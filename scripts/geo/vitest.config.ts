import { defineConfig } from "vitest/config";

// Config propia porque vitest.workspace.ts (raíz) solo incluye src/**. Se corre con:
//   npx vitest run --config scripts/geo/vitest.config.ts
// Pendiente del integrador: sumar "scripts/geo/**/*.test.ts" al proyecto unit del workspace.
export default defineConfig({
  test: { environment: "node", globals: true, include: ["scripts/geo/**/*.test.ts"] },
});
