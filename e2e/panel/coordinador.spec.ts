import { expect, test } from "../support/fixtures";
import { expectBannerDemo } from "../support/invariantes";
import { abrirMenuAcciones, filaDelCasoDelRecorrido } from "../support/panel";
import { RUTA_EJEMPLO_SOLO_LECTURA, RUTA_SEGUIMIENTO_DEMO, VISTA_ESCRITORIO } from "../support/matriz";
import { expectSinTelefonos, registrarRespuestas } from "../support/telefonos";

/**
 * Recorrido del coordinador de ejemplo (sesión creada por e2e/setup): tomar un caso, abrir el
 * hilo mediado, escribir, verlo como la víctima (y no en el enlace de solo lectura) y devolver el
 * caso. Serial: cada paso depende del estado que dejó el anterior, y el último devuelve la BD a como
 * estaba (el caso se libera) para que una segunda corrida local encuentre los mismos casos disponibles.
 */
test.use({ viewport: { width: VISTA_ESCRITORIO.ancho, height: VISTA_ESCRITORIO.alto } });
test.describe.configure({ mode: "serial" });

const RE_ABRIR_HILO = /^\/panel\/relay\/[0-9a-f-]{36}$/;

/** El botón con el que se toma un caso. El glosario del producto lo llama «Tomar caso». */
const TOMAR_CASO = "Tomar caso";

test("el panel muestra los casos de ejemplo y deja claro que son ficticios", async ({ page }) => {
  await page.goto("/panel");
  await expect(page.getByRole("heading", { level: 1, name: /Coordinación/ })).toBeVisible();
  await expectBannerDemo(page);
  await expect(page.getByText("Estás viendo datos de ejemplo.")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /casos abiertos/ })).toBeVisible();
  // Todo caso sembrado se ve como tal: nada que pueda confundirse con una emergencia real.
  await expect(page.getByText("[Ejemplo]").first()).toBeVisible();
});

test("el botón que el recorrido manda a pulsar existe con ese nombre en el panel", async ({ page }) => {
  // El recorrido, el glosario y el panel usan la misma etiqueta («Tomar caso», TERMINOS.tomarCaso):
  // un visitante que sigue el paso 4 tiene que encontrar ese botón con ese nombre.
  await page.goto("/demo#paso-4");
  // Se acota al texto del paso 4: el guion de 90 s de la misma página también nombra «Tomar caso»,
  // y un getByText genérico encontraría dos elementos (strict mode).
  await expect(page.getByText(/Dentro del panel, usa «Tomar caso»/)).toBeVisible();
  await page.goto("/panel");
  await expect(page.getByRole("button", { name: "Tomar caso" }).first()).toBeVisible();
});

test("tomar un caso verificado, abrir el hilo mediado sin ver teléfono y devolverlo", async ({ page, context }) => {
  const red = registrarRespuestas(page);
  await page.goto("/panel");

  // Un caso verificado cuya necesidad está libre. Se le pone una marca para seguir ESE caso aunque
  // la lista se reordene tras revalidar (la marca es un atributo que React no gestiona).
  const tarjeta = page
    .locator("li")
    .filter({ hasText: "✓ Verificado" })
    .filter({ has: page.getByRole("button", { name: TOMAR_CASO }) })
    .first();
  await tarjeta.evaluate((el) => el.setAttribute("data-e2e", "caso-tomado"));
  const mio = page.locator('[data-e2e="caso-tomado"]');
  // Un caso puede tener varias necesidades: tras tomarla, se actúa sobre la que ahora es «Tuyo».
  const fila = mio.locator("li").filter({ hasText: "Tuyo" });

  /** Devuelve la necesidad desde el menú, con su diálogo de confirmación. */
  const liberar = async () => {
    await abrirMenuAcciones(fila);
    await fila.getByRole("button", { name: "Liberar" }).click();
    const dialogo = page.getByRole("dialog", { name: "¿Liberar esta necesidad?" });
    await expect(dialogo).toBeVisible();
    await dialogo.getByRole("button", { name: "Sí, liberar" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Necesidad liberada." })).toBeVisible();
  };

  await mio.getByRole("button", { name: TOMAR_CASO }).first().click();
  try {
    await expect(page.getByRole("status").filter({ hasText: "Necesidad tomada. Ahora es tuya." })).toBeVisible();
    await expect(fila).toHaveCount(1);

    await abrirMenuAcciones(fila);
    await fila.getByRole("button", { name: "Ver contacto" }).click();
    const abrirHilo = fila.getByRole("link", { name: /Abrir hilo de contacto/ });
    await expect(abrirHilo).toBeVisible();
    const href = await abrirHilo.getAttribute("href");
    expect(href).toMatch(RE_ABRIR_HILO);

    // El hilo se abre en otra pestaña para no perder el estado de la tarjeta.
    const hilo = await context.newPage();
    const redHilo = registrarRespuestas(hilo);
    await hilo.goto(href!);
    await expect(hilo.getByRole("heading", { level: 1, name: "Contacto con la persona" })).toBeVisible();
    await expect(hilo.getByText("no ves ni compartes números de teléfono")).toBeVisible();
    await expectSinTelefonos(hilo, redHilo);
    await hilo.close();

    await liberar();
    await expect(mio.getByText("Tuyo")).toHaveCount(0);
    await expect(mio.getByRole("button", { name: TOMAR_CASO }).first()).toBeVisible();

    // Con el caso devuelto, su hilo ya no está activo: se explica en vez de fallar mudo.
    const cerrado = await context.newPage();
    await cerrado.goto(href!);
    await expect(cerrado.getByRole("heading", { name: "Conversación no disponible" })).toBeVisible();
    await cerrado.close();

    await expectSinTelefonos(page, red);
  } finally {
    // Si algo falló a medias, el caso no puede quedar tomado: dejaría la BD sucia para la siguiente corrida.
    if ((await fila.count()) > 0) await liberar().catch(() => undefined);
  }
});

/**
 * Escribe en «Mensaje» y envía. Escribir antes de que React hidrate deja «Enviar» deshabilitado (el
 * estado no vio el texto); bajo carga paralela pasa. Se reintenta hasta que el componente responde,
 * que es lo que haría una persona. Mismo patrón que el test del enlace externo.
 */
async function escribirYEnviar(page: import("@playwright/test").Page, texto: string): Promise<void> {
  const caja = page.getByRole("textbox", { name: "Mensaje" });
  const enviar = page.getByRole("button", { name: "Enviar" });
  await expect(async () => {
    await caja.fill(texto);
    await expect(enviar).toBeEnabled({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  await enviar.click();
}

test("conversar en el caso de ejemplo y verlo desde el seguimiento de la víctima", async ({ page, browser, baseURL }) => {
  const red = registrarRespuestas(page);
  await page.goto("/panel");

  // El caso del recorrido: necesidad EN PROGRESO ya tomada por el coordinador de ejemplo.
  const fila = filaDelCasoDelRecorrido(page);
  await abrirMenuAcciones(fila);
  await fila.getByRole("button", { name: "Ver contacto" }).click();
  const abrirHilo = fila.getByRole("link", { name: /Abrir hilo de contacto/ });
  await expect(abrirHilo).toBeVisible();
  await abrirHilo.click();
  await expect(page.getByRole("heading", { level: 1, name: "Contacto con la persona" })).toBeVisible();

  const marca = Date.now().toString(36);
  const deLaOrg = `Hola, somos el equipo de ejemplo (${marca}). ¿Siguen sin techo?`;
  await escribirYEnviar(page, deLaOrg);
  await expect(page.getByText(deLaOrg)).toBeVisible();
  await expect(page.getByText(deLaOrg).locator("xpath=following-sibling::p")).toContainText("Tú");

  // La víctima: contexto limpio, sin sesión, solo con el enlace privado.
  const victima = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
  const paginaVictima = await victima.newPage();
  const redVictima = registrarRespuestas(paginaVictima);
  await paginaVictima.goto(RUTA_SEGUIMIENTO_DEMO);
  await expect(paginaVictima.getByText(deLaOrg)).toBeVisible();

  const respuesta = `Gracias, seguimos sin techo (${marca}).`;
  await escribirYEnviar(paginaVictima, respuesta);
  await expect(paginaVictima.getByText(respuesta)).toBeVisible();
  await expectSinTelefonos(paginaVictima, redVictima);
  await victima.close();

  // Y vuelve al coordinador, como mensaje "de la persona".
  await page.reload();
  await expect(page.getByText(respuesta)).toBeVisible();
  await expect(page.getByText(respuesta).locator("xpath=following-sibling::p")).toContainText("La persona");
  await expectSinTelefonos(page, red);
});

test("el enlace de solo lectura no muestra lo escrito en el ejemplo ni guarda respuestas", async ({ browser, baseURL }) => {
  const visita = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
  const pagina = await visita.newPage();
  const red = registrarRespuestas(pagina);
  const envios: string[] = [];
  pagina.on("request", (r) => {
    if (r.method() === "POST") envios.push(r.url());
  });
  await pagina.goto(RUTA_EJEMPLO_SOLO_LECTURA);
  await expect(pagina.getByText("¿Siguen sin techo esta noche?")).toBeVisible();
  // El test anterior dejó en el hilo un mensaje de la organización y otro de la persona.
  await expect(pagina.getByText(/somos el equipo de ejemplo|Gracias, seguimos sin techo/)).toHaveCount(0);

  await escribirYEnviar(pagina, "Prueba que no sale del navegador.");
  await expect(pagina.getByText("Solo tú ves esto")).toBeVisible();
  expect(envios).toEqual([]);
  await expectSinTelefonos(pagina, red);

  // Tampoco por la API, saltándose la pantalla.
  const directo = await pagina.request.post(`/api${RUTA_EJEMPLO_SOLO_LECTURA}`, { data: {} });
  expect(directo.status()).toBe(403);
  await visita.close();
});

test("un mensaje con enlace externo se bloquea y se explica por qué", async ({ page, vigilante }) => {
  // El bloqueo es un 409 deliberado: el navegador lo registra como error de recurso, no es un fallo.
  vigilante.permitirConsola(/409/);
  await page.goto("/panel");
  const fila = filaDelCasoDelRecorrido(page);
  await abrirMenuAcciones(fila);
  await fila.getByRole("button", { name: "Ver contacto" }).click();
  await fila.getByRole("link", { name: /Abrir hilo de contacto/ }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Contacto con la persona" })).toBeVisible();
  const caja = page.getByRole("textbox", { name: "Mensaje" });
  const enviar = page.getByRole("button", { name: "Enviar" });
  // Escribir antes de que React hidrate deja el botón deshabilitado (el estado no vio el texto):
  // se reintenta hasta que el componente ya responde, que es lo que haría una persona.
  await expect(async () => {
    await caja.fill("Mira esto http://sitio-raro.example/pago");
    await expect(enviar).toBeEnabled({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  await enviar.click();
  // Hoy la API no devuelve `razones`, así que el aviso es el genérico y no el «Quita los enlaces»
  // que el componente sabe mostrar (followup de B5). Si algún día las devuelve, este test debe
  // endurecerse a esa frase.
  await expect(page.getByRole("alert").filter({ hasText: "no cumple las reglas de Puente" })).toBeVisible();
  // Lo escrito sigue en la caja (para corregirlo) y NO entró a la conversación.
  await expect(caja).toHaveValue(/sitio-raro\.example/);
  await expect(page.getByRole("listitem").filter({ hasText: "sitio-raro.example" })).toHaveCount(0);
});
