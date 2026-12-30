import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { expectAccesible } from "../support/axe";
import { expectSinScrollHorizontal } from "../support/invariantes";
import { esperarPaginaAsentada, irA } from "../support/navegacion";
import { BOTON_DICTAR, BOTON_ENVIAR_UBICACION, ETIQUETA_TELEFONO, TITULO_A2 } from "../../src/components/sos-atrapado/textos";
import { CHIPS_PELIGROS } from "../../src/content/atrapado/chips";

/**
 * Ronda 5 de UX, navegación y flujos: llegar al seguimiento, no perder la ubicación ya obtenida,
 * la lista de municipios sin tapar "Siguiente", el formulario escrito alineado y el país elegido.
 */

const CODIGO = /^[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{2,3}$/;
const BUSCAR = { name: "Buscar mi ubicación" } as const;

async function ubicacionFija(page: Page) {
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation({ latitude: 4.711, longitude: -74.0721, accuracy: 20 });
}

/** El Plus Code que la persona está viendo (el de los paneles ocultos no cuenta). */
const codigoVisible = (page: Page) => page.getByRole("main").getByText(CODIGO).filter({ visible: true }).first();

test("el menú y el pie llevan a 'Volver a tu caso', sin token y con el país", async ({ page }) => {
  await irA(page, "/?pais=MX");
  const pie = page.getByRole("contentinfo").getByRole("link", { name: "Volver a tu caso" });
  await expect(pie).toHaveAttribute("href", "/seguimiento?pais=MX");
  await page.getByRole("banner").getByText("Menú", { exact: true }).click();
  const enMenu = page.getByRole("navigation", { name: "Menú de Puente" }).getByRole("link", { name: "Volver a tu caso" });
  await expect(enMenu).toHaveAttribute("href", "/seguimiento?pais=MX");
  await enMenu.click();
  await expect(page).toHaveURL(/\/seguimiento\?pais=MX$/);
  await expect(page.getByRole("heading", { level: 1, name: "Volver a tu caso" })).toBeVisible();
});

test("abrir un caso desde /seguimiento conserva el país", async ({ page }) => {
  await irA(page, "/seguimiento?pais=MX");
  await esperarPaginaAsentada(page);
  await page.getByLabel(/Pega tu enlace/).fill("demo-seguimiento-ejemplo-solo-lectura-00001");
  await page.getByRole("button", { name: "Abrir mi seguimiento" }).click();
  await expect(page).toHaveURL(/\/seguimiento\/demo-seguimiento-ejemplo-solo-lectura-00001\?pais=MX$/);
});

test("el mapa dice que sus zonas son de Colombia solo con otro país elegido", async ({ page }) => {
  const nota = page.getByText("Las zonas de este mapa son de Colombia.");
  await irA(page, "/mapa?pais=MX");
  await expect(nota).toBeVisible();
  await irA(page, "/mapa");
  await expect(nota).toHaveCount(0);
});

test("/sos/atrapado: la ubicación buscada en 'letra grande' sirve en el mensaje, sin señal y sin guardar nada", async ({ page, context }) => {
  await ubicacionFija(page);
  await irA(page, "/sos/atrapado");
  await esperarPaginaAsentada(page);
  await context.setOffline(true);
  await page.getByRole("link", { name: BOTON_DICTAR }).first().click();
  await page.getByRole("button", BUSCAR).filter({ visible: true }).click();
  const codigo = await codigoVisible(page).innerText();

  await page.getByRole("link", { name: BOTON_ENVIAR_UBICACION }).first().click();
  await expect(codigoVisible(page)).toHaveText(codigo);
  // Escribir dónde se está y volver a la letra grande tampoco la pierde.
  await page.getByLabel(/^Dónde estás/).filter({ visible: true }).fill("junto al parque");
  await page.getByRole("link", { name: BOTON_DICTAR }).first().click();
  await expect(codigoVisible(page)).toHaveText(codigo);
  await expect(page.getByRole("main").locator("dd").filter({ hasText: "junto al parque" })).toBeVisible();
  await context.setOffline(false);
  const guardado = await page.evaluate(() => localStorage.length + sessionStorage.length);
  expect(guardado).toBe(0);
  // Ni en la ruta, ni en la consulta ni en el fragmento (decodificados: el "+" del código viaja como %2B).
  const direccion = new URL(page.url());
  expect({ ruta: direccion.pathname, consulta: direccion.search, fragmento: direccion.hash }).toEqual({
    ruta: "/sos/atrapado",
    consulta: "",
    fragmento: "",
  });
});

test("/sos/atrapado: escribir 'dónde estás' en la letra grande no pierde el campo tras abrir el mensaje", async ({ page }) => {
  await irA(page, "/sos/atrapado");
  await page.getByRole("link", { name: BOTON_ENVIAR_UBICACION }).first().click();
  await page.getByRole("link", { name: BOTON_DICTAR }).first().click();
  const campo = page.getByLabel(/^Dónde estás/).filter({ visible: true });
  await campo.pressSequentially("calle 45");
  await expect(campo).toHaveValue("calle 45");
  await expect(campo).toBeFocused();
});

test("/sos/atrapado/dictar: pasar al mensaje no recarga ni pierde la ubicación", async ({ page, context, vigilante }, info) => {
  // Sin red a propósito: los enlaces que entran en pantalla intentan precargarse y el navegador lo anota.
  vigilante.permitirConsola(/ERR_INTERNET_DISCONNECTED/);
  await ubicacionFija(page);
  await irA(page, "/sos/atrapado/dictar");
  await esperarPaginaAsentada(page);
  await page.getByRole("button", BUSCAR).click();
  const codigo = await codigoVisible(page).innerText();
  await context.setOffline(true);
  await page.getByRole("link", { name: BOTON_ENVIAR_UBICACION }).click();
  await expect(page.getByRole("heading", { level: 2, name: TITULO_A2 })).toBeFocused();
  await expect(codigoVisible(page)).toHaveText(codigo);
  await expect(page).toHaveURL(/\/sos\/atrapado\/dictar$/);
  await context.setOffline(false);
  await expectAccesible(page, info);
});

test("/sos/atrapado: lo escrito en el mensaje sale en la letra grande", async ({ page }) => {
  await irA(page, "/sos/atrapado");
  await esperarPaginaAsentada(page);
  await page.getByRole("link", { name: BOTON_ENVIAR_UBICACION }).first().click();
  // La letra grande se llena cuando hay ubicación o "dónde estás"; con eso salen también los demás datos.
  await page.getByLabel(/^Dónde estás/).filter({ visible: true }).fill("junto al parque");
  await page.getByLabel(ETIQUETA_TELEFONO).fill("3001234567");
  await page.getByRole("checkbox", { name: CHIPS_PELIGROS[0].etiqueta }).check();
  await page.getByRole("link", { name: BOTON_DICTAR }).first().click();
  const datos = page.getByRole("main").locator("dd").filter({ visible: true });
  await expect(datos.filter({ hasText: "3001234567" })).toBeVisible();
  await expect(datos.filter({ hasText: CHIPS_PELIGROS[0].etiqueta })).toBeVisible();
});

test("/solicitar?modo=escribir: la confirmación conserva 'Volver a elegir' y el ejemplo", async ({ page }) => {
  await irA(page, "/solicitar?modo=escribir");
  await esperarPaginaAsentada(page);
  await page.getByLabel(/¿Qué está pasando\?|Cuéntanos|necesitas/i).first().fill("Necesitamos agua potable para cuatro personas");
  const departamento = page.getByLabel("Departamento");
  const departamentoEjemplo = departamento.locator("option", { hasText: /^risaralda$/i });
  await expect(departamentoEjemplo).toHaveCount(1);
  await departamento.selectOption((await departamentoEjemplo.getAttribute("value"))!);
  await page.getByRole("combobox", { name: /^Municipio/ }).fill("Perei");
  await page.getByRole("option", { name: /^Pereira/i }).click();
  await page.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: "Enviar con datos ficticios" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Solicitud ficticia registrada" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: /volver a elegir/i })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: /caso de ejemplo/i }).first()).toBeVisible();
});

for (const vista of [
  { ancho: 320, alto: 568 },
  { ancho: 1440, alto: 900 },
]) {
  test.describe(`${vista.ancho}x${vista.alto}`, () => {
    test.use({ viewport: { width: vista.ancho, height: vista.alto } });

    test("/solicitar: la lista de municipios no tapa 'Siguiente' y el toque en el botón llega", async ({ page }) => {
      await irA(page, "/solicitar");
      const departamento = page.getByLabel("Departamento");
      const antioquia = departamento.locator("option", { hasText: /^antioquia$/i });
      await expect(antioquia).toHaveCount(1);
      await departamento.selectOption((await antioquia.getAttribute("value"))!);
      const municipio = page.getByRole("combobox", { name: /^Municipio/ });
      await municipio.fill("Med");
      const lista = page.getByRole("listbox").filter({ visible: true });
      await expect(lista).toBeVisible();
      const siguiente = page.getByRole("button", { name: "Siguiente" });
      const [l, s] = [(await lista.boundingBox())!, (await siguiente.boundingBox())!];
      expect(s.y, "'Siguiente' queda debajo de la lista").toBeGreaterThanOrEqual(l.y + l.height - 0.5);
      await expectSinScrollHorizontal(page);
      // El toque llega al botón (sin municipio elegido sale el error) y cierra la lista.
      await siguiente.click();
      await expect(page.getByRole("alert").filter({ hasText: /municipio/i })).toBeVisible();
      await expect(lista).toHaveCount(0);
      // Y elegir de la lista sigue funcionando.
      await municipio.fill("Medell");
      await page.getByRole("option", { name: /^Medellín/i }).click();
      await expect(municipio).toHaveValue(/medell/i);
      await expect(lista).toHaveCount(0);
    });

    test("/solicitar?modo=escribir: los enlaces van dentro de <main>, alineados con el título", async ({ page }) => {
      await irA(page, "/solicitar?modo=escribir");
      const titulo = (await page.getByRole("heading", { level: 1, name: "Pedir ayuda" }).boundingBox())!;
      for (const nombre of [/volver a elegir/i, /caso de ejemplo/i]) {
        const caja = (await page.getByRole("main").getByRole("link", { name: nombre }).boundingBox())!;
        const enSuPropiaLinea = vista.ancho < 768;
        if (enSuPropiaLinea) expect(Math.abs(caja.x - titulo.x), String(nombre)).toBeLessThanOrEqual(0.5);
        else expect(caja.x, String(nombre)).toBeGreaterThanOrEqual(titulo.x - 0.5);
      }
      await expectSinScrollHorizontal(page);
    });
  });
}
