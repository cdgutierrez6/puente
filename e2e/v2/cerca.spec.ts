import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { irA } from "../support/navegacion";

/**
 * "Hay alguien atrapado cerca" (T10.12): /sos/cerca. Corre en `v2` y en los móviles.
 *
 * NO VERIFICADO al escribirlo: necesita BD + `next build` (sin Docker en la máquina del autor).
 * Se verifica en CI.
 *
 * Qué defiende (criterios de T10.12 y correcciones del juez 14):
 *  - la llamada es lo primero que se puede tocar, a 320 px;
 *  - B0 con "Sí, hay peligro" NO muestra ningún paso de ayuda: solo "Aléjate" y volver a empezar;
 *  - nunca aparecen instrucciones de extracción, de mover escombros ni símbolos INSARAG;
 *  - lo bloqueado (consejos sin firma) no se renderiza: se dice "llama y pregunta";
 *  - el modo remoto manda llamar al número del lugar donde está la persona y NO ir a la zona;
 *  - nada se envía, nada se guarda, y se dice que no se registró nada;
 *  - axe sin violaciones serias en 320, 390 y 1280 px, claro y oscuro.
 */

const VISTAS = [
  { ancho: 320, alto: 568 },
  { ancho: 390, alto: 844 },
  { ancho: 1280, alto: 800 },
] as const;
const TEMAS = ["claro", "oscuro"] as const;

/** Lo que /sos/cerca nunca debe decir: son instrucciones de rescate, no de apoyo. */
const PROHIBIDO_EN_CERCA = [
  /\bextra(?:er|e|iga|cci[oó]n)\b/i,
  /mueve(?:s|r)? (?:los )?escombros/i,
  /retira(?:r)? (?:los )?escombros/i,
  /\bINSARAG\b/i,
  /\bpara rescatar\b/i,
  /en camino/i,
  /llegaremos/i,
  /\bminutos\b/i,
  /patrocin|sponsor|donaci/i,
] as const;

test.describe("320 x 568", () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

  test("la llamada es lo primero que se toca, antes de cualquier pregunta, y se ve sin desplazarse", async ({ page }) => {
    await irA(page, "/sos/cerca");
    const primero = await page.evaluate(() => document.querySelector<HTMLAnchorElement>("main a[href], main button")?.getAttribute("href") ?? "boton");
    expect(primero, "lo primero enfocable en main debe ser tel:").toMatch(/^tel:/);
    await expect(page.getByRole("link", { name: /^Llamar/ }).first()).toBeInViewport();
    await expectSinScrollHorizontal(page);
  });
});

test("B0 con peligro: se detiene, no muestra ningún paso de ayuda ni pide datos", async ({ page }) => {
  await irA(page, "/sos/cerca");
  await page.getByRole("button", { name: "Sí, estoy en el lugar" }).click();
  await expect(page.getByRole("heading", { name: "Primero, tu seguridad" })).toBeVisible();
  await expect(page.getByText("No entres a edificios dañados.")).toBeVisible();

  await page.getByRole("button", { name: "Sí, hay peligro" }).click();
  await expect(page.getByRole("heading", { name: "Aléjate. Llama desde un sitio seguro." })).toBeVisible();

  const cuerpo = await page.locator("main").innerText();
  for (const aparece of ["Llama y avisa", "Mientras llega el personal", "Datos que te pueden pedir", "Avisa a alguien de confianza"]) {
    expect(cuerpo, `con peligro no debe aparecer "${aparece}"`).not.toContain(aparece);
  }
  await expect(page.getByRole("link", { name: /^Llamar/ }).first()).toBeVisible();

  // Volver a empezar sí regresa a la pregunta inicial.
  await page.getByRole("button", { name: "Ya estoy en un sitio seguro: volver a empezar" }).click();
  await expect(page.getByRole("heading", { name: "¿Estás en el lugar donde está la persona?" })).toBeVisible();
});

test("B0 sin peligro: llama y avisa, y los consejos sin firma NO se muestran (se dice que se llame y se pregunte)", async ({ page }) => {
  await irA(page, "/sos/cerca");
  await page.getByRole("button", { name: "Sí, estoy en el lugar" }).click();
  await page.getByRole("button", { name: "No veo ninguno" }).click();
  await expect(page.getByRole("heading", { name: "Llama y avisa" })).toBeVisible();

  // Los chips son de un toque y anuncian su estado (aria-pressed); tocar de nuevo lo quita.
  // Acotado a <main>: en celular el primer botón de la PÁGINA es el "Ver detalles" del aviso de demo.
  const chip = page.getByRole("main").getByRole("button", { pressed: false }).first();
  await chip.click();
  await expect(page.getByRole("main").getByRole("button", { pressed: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("heading", { name: "Mientras llega el personal" })).toBeVisible();
  // Hoy ningún consejo de esta etapa está firmado (ver comentario de la página): debe decirlo, sin rellenar.
  await expect(page.getByText(/Todavía estamos revisando con personas expertas/)).toBeVisible();
  await expect(page.getByText(/Llama al \d+ y pregunta qué hacer mientras tanto/)).toBeVisible();
});

test("modo remoto: llamar al número del lugar de la persona y no ir por tu cuenta", async ({ page }) => {
  await irA(page, "/sos/cerca");
  await page.getByRole("button", { name: /^No, estoy lejos/ }).click();
  await expect(page.getByRole("heading", { name: "Estoy lejos del lugar" })).toBeVisible();
  await expect(page.getByText(/Llama al número de emergencias del lugar donde está la persona/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "No vayas por tu cuenta a la zona" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reúne estos datos" })).toBeVisible();
});

test("ninguna etapa de /sos/cerca dice nada de extracción, escombros, INSARAG, tiempos ni patrocinio", async ({ page }) => {
  await irA(page, "/sos/cerca");
  const recoger = async () => (await page.locator("main").innerText()).toString();
  const textos: string[] = [await recoger()];

  await page.getByRole("button", { name: "Sí, estoy en el lugar" }).click();
  textos.push(await recoger());
  await page.getByRole("button", { name: "No veo ninguno" }).click();
  textos.push(await recoger());
  await page.getByRole("button", { name: "Siguiente" }).click();
  textos.push(await recoger());
  await page.getByRole("button", { name: "Siguiente" }).click();
  textos.push(await recoger());

  await page.goto("/sos/cerca");
  await page.getByRole("button", { name: /^No, estoy lejos/ }).click();
  textos.push(await recoger());

  const todo = textos.join("\n");
  for (const prohibido of PROHIBIDO_EN_CERCA) {
    expect(todo, `texto prohibido en /sos/cerca: ${prohibido}`).not.toMatch(prohibido);
  }
  // Los símbolos de marcado INSARAG ("V", "L-", "D-") como palabras sueltas.
  expect(todo).not.toMatch(/(^|\s)(L-|D-)\S/);
});

test("nada se envía ni se guarda y se dice que Puente no registró nada", async ({ page, context }) => {
  const escrituras: string[] = [];
  page.on("request", (req) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method()) || new URL(req.url()).pathname.startsWith("/api/")) {
      escrituras.push(`${req.method()} ${req.url()}`);
    }
  });
  await irA(page, "/sos/cerca");
  await page.getByRole("button", { name: "Sí, estoy en el lugar" }).click();
  await page.getByRole("button", { name: "No veo ninguno" }).click();
  await page.getByLabel("Dirección o punto de referencia").fill("Calle de ejemplo, junto al parque");
  // El aviso vive en el pie de la página (fuera del paso), así que está en cada etapa.
  await expect(page.locator("main")).toContainText("Puente no registró ninguna solicitud");
  expect(escrituras, "peticiones con efectos o a /api desde /sos/cerca").toEqual([]);
  const almacenamiento = await page.evaluate(() => ({ local: localStorage.length, sesion: sessionStorage.length }));
  expect(almacenamiento).toEqual({ local: 0, sesion: 0 });
  expect((await context.cookies()).filter((c) => c.name !== "puente_apariencia")).toEqual([]);
});

for (const vista of VISTAS) {
  for (const tema of TEMAS) {
    test(`axe sin violaciones serias: ${vista.ancho} px, tema ${tema}, en cada paso`, async ({ page, context, baseURL }, info) => {
      await page.setViewportSize({ width: vista.ancho, height: vista.alto });
      await context.addCookies([{ name: "puente_apariencia", value: tema, url: baseURL ?? "http://127.0.0.1:3100" }]);
      await irA(page, "/sos/cerca");
      await expectAccesible(page, info);
      await page.getByRole("button", { name: "Sí, estoy en el lugar" }).click();
      await expectAccesible(page, info);
      await page.getByRole("button", { name: "No veo ninguno" }).click();
      await expectAccesible(page, info);
      await expectSinScrollHorizontal(page);
      await page.getByRole("button", { name: "Siguiente" }).click();
      await expectAccesible(page, info);
    });
  }
}
