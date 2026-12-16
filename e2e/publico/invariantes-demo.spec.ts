import { expect, test } from "../support/fixtures";
import {
  expect123Visible,
  expectBannerDemo,
  expectBannerDemoPegado,
} from "../support/invariantes";
import { irA } from "../support/navegacion";
import { RUTAS_PUBLICAS, RUTA_SEGUIMIENTO_DEMO, VISTA_MOVIL } from "../support/matriz";
import { telefonosEn } from "../support/telefonos";

/**
 * Invariantes del modo demo: lo que NO puede dejar de ser verdad aunque cambie cualquier pantalla.
 * Son el contrato con el visitante (nada de esto es un dato real, y el 123 siempre está a un toque).
 */

const SOLICITUD_VALIDA = {
  texto: "Somos 4 personas y necesitamos agua potable.",
  codMpio: "66001",
  viaIntake: "AUTO_REPORTE",
  canal: "WEB",
  consentimiento: true,
};

const CLAVE_IDEMPOTENCIA = () => `e2e-${crypto.randomUUID()}`;

test.describe("aviso de demo y 123 en cada superficie pública", () => {
  test.use({ viewport: { width: VISTA_MOVIL.ancho, height: VISTA_MOVIL.alto } });

  for (const ruta of [...RUTAS_PUBLICAS, RUTA_SEGUIMIENTO_DEMO, "/ruta-que-no-existe"]) {
    test(`${ruta}`, async ({ page, vigilante }) => {
      // La 404 es la respuesta correcta de esa ruta; el navegador lo registra como error de recurso.
      if (ruta === "/ruta-que-no-existe") vigilante.permitirConsola(/404/);
      await page.goto(ruta);
      await expectBannerDemo(page);
      await expect123Visible(page);
    });
  }

  test("el aviso de demo sigue pegado arriba al llegar al final de una página larga", async ({ page }) => {
    await irA(page, "/preguntas-frecuentes");
    await expectBannerDemoPegado(page);
  });

  test("/panel sin sesión redirige a /ingresar y conserva el aviso de demo", async ({ page }) => {
    // TC-AUTH-NAV: ruta privada sin sesión → login. El panel con sesión lo cubre e2e/panel.
    await page.goto("/panel");
    await expect(page).toHaveURL(/\/ingresar/);
    await expectBannerDemo(page);
  });
});

test.describe("ninguna página de demo se indexa", () => {
  for (const ruta of ["/", "/mapa", "/solicitar", RUTA_SEGUIMIENTO_DEMO]) {
    test(`${ruta} lleva noindex`, async ({ page }) => {
      await page.goto(ruta);
      const robots = await page.locator('meta[name="robots"]').getAttribute("content");
      expect(robots).toContain("noindex");
    });
  }
});

test.describe("POST /api/solicitudes en demo no crea nada (invariante 1, R3.0)", () => {
  /** Cada caso es lo que un visitante podría escribir por costumbre: ninguno debe leerse ni devolverse. */
  const CUERPOS: ReadonlyArray<{ nombre: string; cambios: Record<string, unknown> }> = [
    { nombre: "teléfono en el contacto", cambios: { contacto: { telefono: "3105551234" } } },
    { nombre: "nombre en el contacto", cambios: { contacto: { nombre: "María Pérez" } } },
    { nombre: "coordenadas exactas", cambios: { latExacta: 4.8133, lngExacta: -75.6961 } },
    { nombre: "teléfono escrito en el texto libre", cambios: { texto: "Llámenme al 310 555 1234 por favor" } },
    { nombre: "correo en el texto libre", cambios: { texto: "Escríbanme a maria@correo.com" } },
    { nombre: "cédula en el texto libre", cambios: { texto: "Mi cédula es 1.234.567.890 y necesito agua" } },
    { nombre: "una solicitud válida y sin datos personales", cambios: {} },
  ];

  for (const caso of CUERPOS) {
    test(caso.nombre, async ({ request }) => {
      const resp = await request.post("/api/solicitudes", {
        data: { ...SOLICITUD_VALIDA, ...caso.cambios },
        headers: { "Idempotency-Key": CLAVE_IDEMPOTENCIA() },
      });
      expect(resp.status()).toBe(403);

      const cuerpo = await resp.text();
      const json = JSON.parse(cuerpo) as { codigo: string; data?: unknown };
      expect(json.codigo).toBe("SOLICITUD_NO_DISPONIBLE_EN_DEMO");
      // No se crea caso ni token de seguimiento, y nunca se devuelve lo que el visitante escribió.
      expect(json.data).toBeUndefined();
      expect(cuerpo).not.toContain("seguimientoToken");
      expect(telefonosEn(cuerpo)).toEqual([]);
      expect(cuerpo).not.toContain("maria@correo.com");
      expect(cuerpo).not.toContain("1.234.567.890");
    });
  }

  test("tras enviar en demo, el mapa no cuenta ninguna solicitud nueva", async ({ request }) => {
    // Prueba por efecto: las cifras de solicitudes que muestra /mapa no cambian tras el POST.
    const antes = await (await request.get("/mapa")).text();
    await request.post("/api/solicitudes", {
      data: SOLICITUD_VALIDA,
      headers: { "Idempotency-Key": CLAVE_IDEMPOTENCIA() },
    });
    const despues = await (await request.get("/mapa")).text();
    const cifras = (h: string) => (h.match(/\d+\s+solicitudes?/gi) ?? []).join("|");
    expect(cifras(despues)).toBe(cifras(antes));
  });

  test("aunque la clave de idempotencia sea inválida, en demo gana el 403 (se rechaza antes de leer nada)", async ({ request }) => {
    const resp = await request.post("/api/solicitudes", {
      data: SOLICITUD_VALIDA,
      headers: { "Idempotency-Key": "corta" },
    });
    expect(resp.status()).toBe(403);
  });
});

test("el token público del caso de ejemplo abre un caso real del seed", async ({ page }) => {
  // Si src/core/demo/constantes.ts cambia el token, matriz.ts queda desfasado: este test lo delata.
  await page.goto(RUTA_SEGUIMIENTO_DEMO);
  await expect(page.getByRole("heading", { level: 1, name: "Seguimiento de tu caso" })).toBeVisible();
  await expect(page.getByText("Enlace inválido o vencido")).toHaveCount(0);
});
