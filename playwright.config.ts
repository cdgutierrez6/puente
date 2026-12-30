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

/**
 * Proyecto E2E de la interfaz v2 (bandera PUENTE_UI). Es OPT-IN (`PUENTE_E2E_V2=1`) para no
 * tocar la corrida existente: sin la variable, la configuración es la de siempre y no se levanta
 * ningún servidor extra. v1 y v2 necesitan servidores distintos porque PUENTE_UI se lee al
 * arrancar el proceso (fail-fast en env.ts): no se puede alternar dentro de una misma corrida.
 * Mismo build (`next build`), otro puerto, otra bandera.
 */
const PUERTO_V2_POR_DEFECTO = 3100;
const incluirV2 = ["1", "true"].includes(process.env.PUENTE_E2E_V2 ?? "");
/**
 * WebKit (proyecto `v2-iphone-13`) es opt-in APARTE y viene apagado: CI solo instala Chromium, y un
 * proyecto sin su navegador falla con "Executable doesn't exist". Para activarlo (solo con v2 activa):
 *   npx playwright install --with-deps webkit
 *   PUENTE_E2E_V2=1 PUENTE_E2E_WEBKIT=1 npx playwright test --project=v2-iphone-13
 * En CI, activarlo exige añadir `webkit` al paso "Instalar ... de Playwright" de .github/workflows/ci.yml
 * y definir PUENTE_E2E_WEBKIT=1 en el paso "Ejecutar E2E v2"; hoy CI corre v2 y v2-pixel-7 (Chromium)
 * pero NO `v2-iphone-13`.
 * `v2-pixel-7` usa Chromium (ya instalado en CI) y solo depende de PUENTE_E2E_V2.
 */
const incluirWebkit = incluirV2 && ["1", "true"].includes(process.env.PUENTE_E2E_WEBKIT ?? "");
const baseURLV2 = process.env.PLAYWRIGHT_BASE_URL_V2 ?? `http://127.0.0.1:${PUERTO_V2_POR_DEFECTO}`;
const urlV2 = new URL(baseURLV2);
const esLocalV2 = ["127.0.0.1", "localhost"].includes(urlV2.hostname);

/**
 * Specs de v2 que tienen sentido en un teléfono real: lo que usa una persona en peligro o la
 * primera pantalla de la vitrina. Una sola lista para los dos proyectos móviles.
 */
const ARCHIVOS_V2_MOVIL = [
  "v2/sos.spec.ts",
  "v2/atrapado.spec.ts",
  "v2/cerca.spec.ts",
  "v2/recursos-amenaza.spec.ts",
  "v2/vitrina.spec.ts",
  "v2/pais-shell.spec.ts",
  "v2/chrome-movil.spec.ts",
  "v2/borrar-caso.spec.ts",
  "v2/ronda3-ux.spec.ts",
  "v2/ronda4-ux.spec.ts",
  "v2/ronda5-ux.spec.ts",
  "v2/ronda5-navegacion.spec.ts",
  "v2/tema-oscuro.spec.ts",
  "v2/app-instalable.spec.ts",
];

/** Entorno del proceso actual sin valores indefinidos, para extenderlo con la bandera del servidor. */
const entornoActual = (): Record<string, string> =>
  Object.fromEntries(Object.entries(process.env).filter((par): par is [string, string] => par[1] !== undefined));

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
    ...(incluirV2
      ? [
          {
            name: "v2",
            testMatch: "v2/**/*.spec.ts",
            use: { ...devices["Desktop Chrome"], baseURL: baseURLV2 },
          },
          // Móviles (T10.26; pendiente de la Ronda 2): los mismos specs de persona afectada contra el
          // servidor v2, en Safari de iPhone (WebKit, donde `tel:` y la geolocalización se comportan
          // distinto) y en Chrome de Android. Solo los specs que importan en un teléfono: el resto de v2
          // ya corre en escritorio. El proyecto de iPhone solo se activa con PUENTE_E2E_WEBKIT=1
          // (requiere `npx playwright install webkit`); CI instala solo Chromium y lo deja apagado.
          ...(incluirWebkit
            ? [
                {
                  name: "v2-iphone-13",
                  testMatch: ARCHIVOS_V2_MOVIL,
                  use: { ...devices["iPhone 13"], baseURL: baseURLV2 },
                },
              ]
            : []),
          {
            name: "v2-pixel-7",
            testMatch: ARCHIVOS_V2_MOVIL,
            use: { ...devices["Pixel 7"], baseURL: baseURLV2 },
          },
        ]
      : []),
  ],

  webServer: [
    ...(esLocal
      ? [
          {
            command: `npx next start --hostname ${url.hostname} --port ${url.port || PUERTO_POR_DEFECTO}`,
            url: baseURL,
            // En CI y en local con servidor ya arriba se reutiliza; solo arranca uno si no hay ninguno.
            reuseExistingServer: true,
            timeout: 60_000,
            // Fija v1 explícitamente: una PUENTE_UI=v2 olvidada en la shell no debe convertir
            // los E2E existentes en pruebas de la v2.
            env: { ...entornoActual(), PUENTE_UI: "v1" },
          },
        ]
      : []),
    ...(incluirV2 && esLocalV2
      ? [
          {
            command: `npx next start --hostname ${urlV2.hostname} --port ${urlV2.port || PUERTO_V2_POR_DEFECTO}`,
            url: baseURLV2,
            reuseExistingServer: true,
            timeout: 60_000,
            env: { ...entornoActual(), PUENTE_UI: "v2" },
          },
        ]
      : []),
  ],
});
