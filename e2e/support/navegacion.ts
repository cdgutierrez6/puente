import { expect, type Page } from "@playwright/test";

/**
 * Señal de "la página terminó de pintar lo que importa", por ruta. No se usa `networkidle`: el
 * mapa mantiene tráfico propio (zonas, tiles) y nunca queda en reposo, así que esperarlo agota el
 * timeout sin que haya ningún fallo real. Esperar un elemento concreto es más rápido y dice
 * QUÉ faltó cuando falla.
 */
const SENAL_DE_LISTO: Record<string, (page: Page) => ReturnType<Page["locator"]>> = {
  "/mapa": (page) => page.getByRole("region", { name: "Tabla de zonas, desplazable" }),
  // v1: el formulario (#texto). v2: el asistente de 6 pasos, que no tiene #texto y se reconoce por su h1.
  // Ambos son contenido hidratado propio de la ruta; `.or` evita ramificar por versión en cada spec.
  "/solicitar": (page) => page.locator("#texto").or(page.getByRole("heading", { level: 1, name: "Pedir ayuda" })).first(),
  // /sos es corta y sin datos: su señal es el título (h1). Esperar el 123 aquí ocultaría un h1 ausente.
  "/sos": (page) => page.getByRole("heading", { level: 1 }),
};

/**
 * Rutas públicas añadidas en la Ronda 2. Fuente única para los specs que recorran "lo nuevo"
 * (matriz responsive, axe). Un test unitario (sitio.test.ts) comprueba que cada una está
 * declarada en src/lib/sitio.ts, así esta lista no se desfasa en silencio.
 */
export const RUTAS_NUEVAS_R2 = [
  "/sos",
  "/apoyar",
  "/para-empresas",
  "/hoja-de-ruta",
  "/transparencia",
  "/demo/panel",
] as const;

/**
 * Rutas públicas añadidas en la Ronda 3 (multiamenaza y persona atrapada). Misma garantía que
 * RUTAS_NUEVAS_R2: sitio.test.ts exige que cada una esté declarada en src/lib/sitio.ts.
 * `/recursos/[amenaza]` no está aquí porque es dinámica: su ejemplo concreto vive en
 * EJEMPLOS_RUTAS_DINAMICAS.
 */
export const RUTAS_NUEVAS_R3 = [
  "/sos/atrapado",
  "/sos/atrapado/dictar",
  "/sos/atrapado/ubicacion",
  "/sos/cerca",
  "/recursos/prepara-tu-telefono",
  "/buscar-persona",
] as const;

/** Una URL real por cada ruta dinámica pública, para que la matriz recorra su plantilla. */
export const EJEMPLOS_RUTAS_DINAMICAS = ["/recursos/sismo"] as const;

/**
 * Rutas de ayuda: donde una persona puede estar en riesgo. Ahí el patrocinio no puede aparecer
 * (decisión del juez: nada de /apoyar, Sponsors ni donaciones). Los specs lo recorren.
 */
export const RUTAS_DE_AYUDA = ["/solicitar", "/sos", ...RUTAS_NUEVAS_R3, ...EJEMPLOS_RUTAS_DINAMICAS] as const;

/** Navega y espera a que el contenido principal (o la señal propia de la ruta) esté visible. */
export async function irA(page: Page, ruta: string): Promise<void> {
  await page.goto(ruta);
  const rutaSinQuery = ruta.split(/[?#]/)[0];
  const senal = SENAL_DE_LISTO[rutaSinQuery];
  await expect(senal ? senal(page) : page.locator("main").first()).toBeVisible();
}

/**
 * Un error de GPS que NO es "permiso denegado" (p. ej. sin señal) no se da por definitivo: la
 * app sigue buscando durante toda su ventana (VENTANA_POR_DEFECTO_MS = 20 s en
 * src/lib/geoloc/obtener-ubicacion.ts) por si el GPS se recupera, y recién entonces muestra el
 * motivo. Los tests que esperan ese mensaje deben esperar más que la ventana.
 */
export const ESPERA_MENSAJE_GPS_FALLIDO_MS = 25_000;

/**
 * Deja que la página termine de cargar scripts y prefetch ANTES de cortar la red. Sin esto, el
 * "modo avión" se simula con recursos aún en vuelo: el navegador registra ERR_INTERNET_DISCONNECTED
 * y la página puede quedar sin hidratar, lo que mide el timing del test y no a la app.
 */
export async function esperarPaginaAsentada(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
}

/**
 * Espera a que el mapa deje de moverse (el ajuste inicial de encuadre es animado). Auditar o medir
 * con los marcadores en vuelo da resultados distintos en cada corrida; la condición es "los
 * marcadores llevan dos muestras seguidas en el mismo sitio", no un sleep.
 */
export async function esperarMapaEstable(page: Page): Promise<void> {
  await expect(page.locator("canvas.maplibregl-canvas")).toBeVisible({ timeout: 20_000 });
  let anterior = "";
  await expect
    .poll(
      async () => {
        const actual = await page.locator(".maplibregl-marker").evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect()).map((r) => `${Math.round(r.x)},${Math.round(r.y)}`).join("|"),
        );
        const estable = actual !== "" && actual === anterior;
        anterior = actual;
        return estable;
      },
      { timeout: 20_000, intervals: [250] },
    )
    .toBe(true);
}
