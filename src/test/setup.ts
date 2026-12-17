// Setup de tests. Carga .env (sin sobrescribir variables ya definidas); en CI, DATABASE_URL viene
// del workflow y manda.
import "dotenv/config";
import { evaluarUrlDeTest, exigirBdDeTest } from "./helpers/guardaBd";

// URL inerte para el proyecto "unit": ahí NO hay Postgres, y así un .env apuntando a la BD de
// desarrollo nunca puede ser tocado por un test unitario que importe lib/db por error.
const URL_INERTE_UNIT = "postgresql://test:test@localhost:5432/test?schema=public";

if (process.env.PUENTE_TEST_PROJECT === "integration") {
  // DATABASE_URL_TEST gana sobre DATABASE_URL: permite tener la BD de desarrollo en .env y aun
  // así correr la integración contra una BD aparte.
  const url = process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL ?? "";
  exigirBdDeTest(url, { CI: process.env.CI }); // aborta ANTES de que cualquier test consulte
  process.env.DATABASE_URL = url;
} else if (!process.env.DATABASE_URL || !evaluarUrlDeTest(process.env.DATABASE_URL, { CI: process.env.CI }).segura) {
  process.env.DATABASE_URL = URL_INERTE_UNIT;
}

// Fallbacks para runs sin .env ni env de CI. getServerEnv es fail-fast.
// NO se define ANTHROPIC_API_KEY → el orquestador usa el fallback por reglas (camino testeado).
process.env.AUTH_SECRET ??= "test-secret-para-vitest-0000";
// NODE_ENV lo fija vitest (=test); no se reasigna (es de solo lectura en los tipos de Next).
