// Setup de tests: provee la config mínima de entorno para que getServerEnv (fail-fast) no
// aborte. Los tests de triage no tocan la DB; DATABASE_URL es un dummy válido en forma.
// NO se define ANTHROPIC_API_KEY → el orquestador usa el fallback por reglas (camino testeado).
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test?schema=public";
process.env.AUTH_SECRET ??= "test-secret-para-vitest-0000";
// NODE_ENV lo fija vitest (=test); no se reasigna (es de solo lectura en los tipos de Next).
