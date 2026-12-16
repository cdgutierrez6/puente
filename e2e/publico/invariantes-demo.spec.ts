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

test.describe("POST /api/solicitudes en demo rechaza datos personales con 422", () => {
  /** Cada caso es un dato personal que un visitante podría escribir por costumbre. */
  const CASOS_RECHAZADOS: ReadonlyArray<{ nombre: string; cambios: Record<string, unknown>; campo: string }> = [
    { nombre: "teléfono en el contacto", cambios: { contacto: { telefono: "3105551234" } }, campo: "contacto.telefono" },
    { nombre: "nombre en el contacto", cambios: { contacto: { nombre: "María Pérez" } }, campo: "contacto.nombre" },
    { nombre: "dirección exacta", cambios: { contacto: { direccionExacta: "Calle 12 # 3-45" } }, campo: "contacto.direccionExacta" },
    { nombre: "coordenadas exactas", cambios: { latExacta: 4.8133, lngExacta: -75.6961 }, campo: "latExacta" },
    { nombre: "teléfono escrito en el texto libre", cambios: { texto: "Llámenme al 310 555 1234 por favor" }, campo: "texto" },
    { nombre: "teléfono con indicativo y guiones", cambios: { texto: "Mi celular es +57 310-555-1234" }, campo: "texto" },
    { nombre: "cédula en el texto libre", cambios: { texto: "Mi cédula es 1.234.567.890 y necesito agua" }, campo: "texto" },
    { nombre: "correo en el texto libre", cambios: { texto: "Escríbanme a maria@correo.com" }, campo: "texto" },
    { nombre: "dirección en el texto libre", cambios: { texto: "Vivimos en la carrera 7 # 12-34" }, campo: "texto" },
  ];

  for (const caso of CASOS_RECHAZADOS) {
    test(caso.nombre, async ({ request }) => {
      const resp = await request.post("/api/solicitudes", {
        data: { ...SOLICITUD_VALIDA, ...caso.cambios },
        headers: { "Idempotency-Key": CLAVE_IDEMPOTENCIA() },
      });
      expect(resp.status()).toBe(422);

      const cuerpo = await resp.text();
      const json = JSON.parse(cuerpo) as { codigo: string; errores?: Array<{ campo: string }> };
      expect(json.codigo).toBe("DATOS_PERSONALES_EN_DEMO");
      expect(json.errores?.map((e) => e.campo)).toContain(caso.campo);
      // El error nunca debe devolver el dato que el visitante acaba de escribir.
      expect(telefonosEn(cuerpo)).toEqual([]);
      expect(cuerpo).not.toContain("maria@correo.com");
      expect(cuerpo).not.toContain("1.234.567.890");
    });
  }

  test("un mensaje sin datos personales sí se acepta y se triagea por reglas, sin IA", async ({ request }) => {
    const resp = await request.post("/api/solicitudes", {
      data: SOLICITUD_VALIDA,
      headers: { "Idempotency-Key": CLAVE_IDEMPOTENCIA() },
    });
    expect(resp.status()).toBe(201);

    const { data } = (await resp.json()) as {
      data: { casoId: string; fuenteTriage: string; seguimientoToken?: string };
    };
    // Es el invariante que importa aunque el entorno tenga ANTHROPIC_API_KEY: en demo la IA no se llama.
    expect(data.fuenteTriage).toBe("REGLAS");
    expect(data.seguimientoToken).toBeTruthy();
  });

  test("sin clave de idempotencia válida se rechaza (el token de seguimiento depende de ella)", async ({ request }) => {
    const resp = await request.post("/api/solicitudes", {
      data: SOLICITUD_VALIDA,
      headers: { "Idempotency-Key": "corta" },
    });
    expect(resp.status()).toBe(400);
  });
});

test("el token público del caso de ejemplo abre un caso real del seed", async ({ page }) => {
  // Si src/core/demo/constantes.ts cambia el token, matriz.ts queda desfasado: este test lo delata.
  await page.goto(RUTA_SEGUIMIENTO_DEMO);
  await expect(page.getByRole("heading", { level: 1, name: "Seguimiento de tu caso" })).toBeVisible();
  await expect(page.getByText("Enlace inválido o vencido")).toHaveCount(0);
});
