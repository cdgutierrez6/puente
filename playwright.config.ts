import { defineConfig, devices } from "@playwright/test";
import { ARCHIVO_SESION } from "./e2e/support/sesion";

/**
 * E2E de Puente contra la app YA CONSTRUIDA (`next build` + `next start`), no contra `next dev`:
 * el modo desarrollo cambia la CSP (unsafe-eval), el prerenderizado y los tiempos, y un E2E que
 * no ejecuta lo que se despliega verifica otra cosa.
 *
 * Requiere BD con el seed demo (`npm run db:seed:demo`) y DEMO_COORD_PASSWORD en el entorno de
 * la app. En CI el servidor ya está levantado (ver .github/workflows/ci.yml); en local, si
 * PLAYWRIGHT_BASE_URL apunta a esta máquina y no hay servidor, se arranca `next start`.
 */
/**
 * BD propia del E2E. Los tests de integración truncan y siembran la BD de tests, y el E2E necesita
 * el seed demo intacto: compartir una sola BD hace que se pisen (un E2E "rojo" que en realidad es
 * una integración que corrió antes). Si `DATABASE_URL_E2E` está definida, el servidor que arranca
 * Playwright usa ESA base; si no, se conserva el flujo anterior (DATABASE_URL tal cual, que es lo
 * que hace CI, donde el job e2e ya tiene su propio servicio Postgres `puente_e2e`).
 * La guarda exige "e2e" en el nombre de la BD, igual que la de tests exige "test": evita apuntar
 * el reseteo de datos de demo a una base real por un copy-paste.
 */
const urlBdE2e = process.env.DATABASE_URL_E2E;
if (urlBdE2e) {
  const nombreBd = new URL(urlBdE2e).pathname.replace(/^\//, "");
  if (!/e2e/i.test(nombreBd)) {
    throw new Error('DATABASE_URL_E2E debe apuntar a una BD cuyo nombre contenga "e2e" (p. ej. puente_e2e).');
  }
  process.env.DATABASE_URL = urlBdE2e;
  process.env.DIRECT_URL = urlBdE2e;
}

const PUERTO_POR_DEFECTO = 3000;
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${PUERTO_POR_DEFECTO}`;
const url = new URL(baseURL);
const esLocal = ["127.0.0.1", "localhost"].includes(url.hostname);
const enCI = Boolean(process.env.CI);
/**
 * Solo para máquinas locales donde el Chromium que pide esta versión de Playwright no está
 * descargado: permite apuntar a otro Chromium ya instalado. En CI no se define y se usa el que
 * instala `npx playwright install chromium`, que es el probado.
 */
const chromiumLocal = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "test-results",
  // Los specs son independientes entre sí, salvo los que mutan datos (panel/), que declaran
  // `serial` donde importa. Paralelizar el resto mantiene la corrida muy por debajo de 10 min.
  fullyParallel: true,
  workers: enCI ? 2 : undefined,
  // Sin reintentos: un test flaky se arregla, no se reintenta a ciegas (REGLA de QA del proyecto).
  retries: 0,
  forbidOnly: enCI,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: enCI ? [["list"], ["html", { open: "never" }]] : [["list"]],

  use: {
    baseURL,
    locale: "es-CO",
    timezoneId: "America/Bogota",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: chromiumLocal ? { executablePath: chromiumLocal } : {},
  },

  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    {
      name: "publico",
      testMatch: "publico/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // Pruebas de las pruebas: cada una ESPERA que un invariante falle, y esperar un fallo cuesta
      // el timeout completo de expect. Un tope corto evita que 10 mutaciones sumen minutos.
      name: "meta",
      testMatch: "meta/**/*.spec.ts",
      expect: { timeout: 2_000 },
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "panel",
      testMatch: "panel/**/*.spec.ts",
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: ARCHIVO_SESION },
    },
  ],

  webServer: esLocal
    ? {
        command: `npx next start --hostname ${url.hostname} --port ${url.port || PUERTO_POR_DEFECTO}`,
        url: baseURL,
        // En CI y en local con servidor ya arriba se reutiliza; solo arranca uno si no hay ninguno.
        reuseExistingServer: true,
        timeout: 60_000,
      }
    : undefined,
});
