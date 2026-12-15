import { defineConfig } from "vitest/config";

// Config EXCLUSIVA de Stryker. Vitest 2.x autodescubre vitest.workspace.ts (con proyecto de
// integración, que aborta sin BD); `workspace` lo reemplaza por una con solo "unit".
export default defineConfig({
  test: { workspace: "./vitest.mutation.workspace.ts" },
});
