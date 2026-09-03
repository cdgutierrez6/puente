// Setup de tests. Carga .env (sin sobrescribir variables ya definidas) para que los tests de
// integración usen la DB real local; en CI, DATABASE_URL viene del workflow y manda.
import "dotenv/config";

// Fallbacks para runs sólo-unitarios (sin .env ni env de CI). getServerEnv es fail-fast.
// NO se define ANTHROPIC_API_KEY → el orquestador usa el fallback por reglas (camino testeado).
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test?schema=public";
process.env.AUTH_SECRET ??= "test-secret-para-vitest-0000";
// NODE_ENV lo fija vitest (=test); no se reasigna (es de solo lectura en los tipos de Next).
