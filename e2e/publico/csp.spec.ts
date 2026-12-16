import { expect, RE_VIOLACION_CSP, test } from "../support/fixtures";
import { irA } from "../support/navegacion";
import { RUTA_SEGUIMIENTO_DEMO } from "../support/matriz";

/**
 * CSP (hoy en "report-only", ver src/lib/csp.ts). Dos garantías distintas:
 *  - La cabecera existe, lleva un nonce NUEVO por petición y no bloquea (todavía).
 *  - Pasar a "enforce" no rompería el sitio: ninguna ruta reporta violaciones en consola.
 *
 * La segunda se cumple en TODAS las rutas: los layouts leen `connection()` y se renderizan por
 * petición, así que cada documento lleva el nonce de SU petición y 'strict-dynamic' puede confiar
 * en sus scripts. (Antes las páginas prerenderizadas se construían sin nonce y violaban la
 * política; esa marca `test.fail` se retiró cuando el test empezó a pasar, tal como estaba previsto.)
 */

/** Antes prerenderizadas; hoy se renderizan por petición (nonce de CSP). Se conserva la lista: son las que lo habrían roto. */
const RUTAS_PRERENDERIZADAS = ["/", "/mapa", "/solicitar", "/demo", "/confianza"];
const RUTAS_DINAMICAS = ["/ingresar", RUTA_SEGUIMIENTO_DEMO];

async function violacionesDe(page: import("@playwright/test").Page, ruta: string): Promise<string[]> {
  const vistas: string[] = [];
  page.on("console", (m) => {
    if (RE_VIOLACION_CSP.test(m.text())) vistas.push(m.text().slice(0, 160));
  });
  await irA(page, ruta);
  return vistas;
}

test.describe("cabecera", () => {
  test("la política de scripts es report-only, con nonce distinto en cada petición", async ({ request }) => {
    const nonceDe = async () => {
      const r = await request.get("/ingresar");
      const csp = r.headers()["content-security-policy-report-only"];
      expect(csp, "falta Content-Security-Policy-Report-Only").toBeTruthy();
      // next.config.ts SÍ aplica en enforce una política mínima (frame-ancestors, anti-clickjacking);
      // lo que no debe estar enforced todavía es la política de scripts.
      const enforzada = r.headers()["content-security-policy"] ?? "";
      expect(enforzada, "script-src pasó a enforce: revisa este test y las violaciones").not.toContain("script-src");
      return /'nonce-([^']+)'/.exec(csp!)?.[1];
    };
    const [a, b] = [await nonceDe(), await nonceDe()];
    expect(a).toBeTruthy();
    expect(a).not.toEqual(b);
  });
});

test.describe("sin violaciones en consola", () => {
  for (const ruta of RUTAS_DINAMICAS) {
    test(`${ruta} (dinámica)`, async ({ page }) => {
      expect(await violacionesDe(page, ruta)).toEqual([]);
    });
  }

  for (const ruta of RUTAS_PRERENDERIZADAS) {
    test(`${ruta} (prerenderizada)`, async ({ page }) => {
      expect(await violacionesDe(page, ruta)).toEqual([]);
    });
  }
});
