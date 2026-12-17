import { randomInt } from "node:crypto";
import { test as base, expect, type ConsoleMessage } from "@playwright/test";

/**
 * `test` extendido: TODO spec lo importa de aquí, no de @playwright/test. Aporta dos cosas que
 * hacen que un E2E sea de confianza:
 *
 *  1. Los tiles del mapa (tile.openstreetmap.org) se interceptan. Un E2E que dependa de un
 *     servidor ajeno es flaky por diseño y no prueba nuestro código. Con `tiles: "caidos"` se
 *     simula la caída para probar el aviso de fallo.
 *  2. Un "vigilante" por test que FALLA ante errores que el usuario no ve pero existen:
 *     excepciones de JS, `console.error` y respuestas 5xx del propio sitio.
 *
 * Las violaciones de CSP NO se vigilan aquí a propósito: hoy la CSP está en report-only y las
 * páginas prerenderizadas incumplen 'strict-dynamic' en TODAS las rutas (ver publico/csp.spec.ts).
 * Vigilarlas en cada test haría que un solo defecto conocido ponga en rojo toda la suite y tape
 * los demás fallos; tienen su propio spec, donde el defecto está documentado y acotado.
 */

type EstadoTiles = "ok" | "caidos";

/** PNG transparente de 1x1: MapLibre lo estira, y basta para que el mapa dé el tile por cargado. */
const PNG_TRANSPARENTE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

/** Mensajes de violación de CSP (Chromium): se filtran del vigilante general, ver nota arriba. */
export const RE_VIOLACION_CSP = /content security policy|refused to (?:load|connect|execute|apply|frame)|violates the following/i;

export interface Vigilante {
  /** Declara un error de consola esperado en ESTE test (p. ej. el de red al simular tiles caídos). */
  permitirConsola(patron: RegExp): void;
  /** Declara un 5xx esperado en ESTE test (p. ej. cuando el test mismo simula la caída de una API). */
  permitir5xx(patron: RegExp): void;
}

/**
 * IP de documentación (TEST-NET-3, RFC 5737) aleatoria por test. El límite de intentos del sitio
 * es por IP; sin esto, todos los tests comparten el cupo y una segunda corrida seguida (o una
 * suite más larga) toparía con 429 sin que haya ningún defecto. Fuera de Vercel el servidor toma
 * el último salto de X-Forwarded-For; en Vercel lo pisa el edge, así que esto nunca falsea la IP
 * de un despliegue real.
 */
function ipAislada(): string {
  return `203.0.113.${randomInt(1, 255)}`;
}

interface Fixtures {
  tiles: EstadoTiles;
  vigilante: Vigilante;
}

export const test = base.extend<Fixtures>({
  tiles: ["ok", { option: true }],

  // El 2.º parámetro se llama `entregar` (no `use`): el nombre `use` del API de Playwright lo toma
  // la regla react-hooks/rules-of-hooks por un hook de React.
  extraHTTPHeaders: async ({}, entregar) => {
    await entregar({ "x-forwarded-for": ipAislada() });
  },

  vigilante: [
    async ({ page, context, tiles }, entregar) => {
      await context.route(/https:\/\/[^/]*tile\.openstreetmap\.org\//, (ruta) =>
        tiles === "ok"
          ? ruta.fulfill({ status: 200, contentType: "image/png", body: PNG_TRANSPARENTE })
          : ruta.abort("failed"),
      );

      const permitidos: RegExp[] = [];
      const permitidos5xx: RegExp[] = [];
      const hallazgos: string[] = [];
      const origen = () => new URL(page.url() === "about:blank" ? "http://localhost" : page.url()).origin;

      page.on("pageerror", (err) => hallazgos.push(`excepción de JS: ${err.message}`));
      page.on("console", (m: ConsoleMessage) => {
        const texto = m.text();
        if (RE_VIOLACION_CSP.test(texto)) return; // lo cubre publico/csp.spec.ts
        if (m.type() === "error" && !permitidos.some((p) => p.test(texto))) {
          hallazgos.push(`console.error: ${texto}`);
        }
      });
      page.on("response", (r) => {
        if (r.status() < 500 || !r.url().startsWith(origen())) return;
        if (!permitidos5xx.some((p) => p.test(r.url()))) hallazgos.push(`${r.status()} en ${r.url()}`);
      });

      await entregar({
        permitirConsola: (patron) => void permitidos.push(patron),
        permitir5xx: (patron) => void permitidos5xx.push(patron),
      });

      expect(hallazgos, "el navegador reportó errores que el usuario no ve").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
