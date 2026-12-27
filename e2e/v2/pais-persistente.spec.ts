import { expect, test } from "../support/fixtures";
import { EJEMPLOS_RUTAS_DINAMICAS, RUTAS_NUEVAS_R2, RUTAS_NUEVAS_R3, irA } from "../support/navegacion";

/** Pantallas públicas con texto propio; `/no-existe` cubre la de 404. */
const RUTAS_CON_TEXTO = [
  "/", "/solicitar", "/solicitar?modo=escribir", "/mapa", "/demo", "/demo/panel", "/ayudar", "/ayudar/registro",
  "/preguntas-frecuentes", "/confianza", "/recursos", "/no-existe",
  "/seguimiento/demo-seguimiento-ejemplo-solo-lectura-00001",
  ...RUTAS_NUEVAS_R2, ...RUTAS_NUEVAS_R3, ...EJEMPLOS_RUTAS_DINAMICAS, "/recursos/inundacion",
];

/** El país elegido acompaña a la persona, y lo que arregló la ronda 2 en /sos/atrapado y /solicitar. */
test.describe("país persistente y recorrido de la ronda 2", () => {
  test("un enlace cualquiera del sitio conserva ?pais= y el mapa no ofrece el 123", async ({ page }) => {
    await irA(page, "/mapa?pais=MX");
    await expect(page.locator('a[href="tel:123"]')).toHaveCount(0);
    await expect(page.getByRole("main").locator('a[href="tel:911"]').first()).toBeVisible();
    // Un enlace que NO trae el país en el href: lo resuelve ConservarPais. El pie ya lo trae (EnlaceConPais),
    // así que se le quita para seguir probando esa red de seguridad.
    const enlace = page.locator('footer a[href^="/"]').first();
    await expect(enlace).toHaveAttribute("href", /\?pais=MX$/);
    const destino = await enlace.evaluate((a) => {
      const limpio = a.getAttribute("href")!.split("?")[0];
      a.setAttribute("href", limpio);
      return limpio;
    });
    await enlace.click();
    await expect(page).toHaveURL(new RegExp(`${destino}\\?pais=MX`));
    await expect(page.getByRole("region", { name: "Aviso de seguridad" }).locator('a[href="tel:123"]')).toHaveCount(0);
  });

  test("el href de todo enlace interno ya lleva el país (abrir en otra pestaña, copiar)", async ({ page }) => {
    for (const ruta of ["/", "/recursos", "/recursos/sismo", "/buscar-persona", "/seguimiento", "/solicitar?modo=escribir"]) {
      await irA(page, `${ruta}${ruta.includes("?") ? "&" : "?"}pais=MX`);
      await expect
        .poll(
          () => page.locator('a[href^="/"]').evaluateAll((els) => els.map((a) => a.getAttribute("href")!).filter((h) => !h.includes("pais=MX"))),
          { message: ruta },
        )
        .toEqual([]);
    }
  });

  test("/solicitar?pais=MX nombra el país en el aviso rojo", async ({ page }) => {
    await irA(page, "/solicitar?pais=MX");
    await expect(page.getByRole("region", { name: "Aviso de seguridad" })).toContainText("911 para México");
    await page.setViewportSize({ width: 320, height: 568 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

  test("/buscar-persona ofrece el número del país, no 112 y 911 sin confirmar", async ({ page }) => {
    await irA(page, "/buscar-persona");
    await expect(page.getByRole("main").locator('a[href^="tel:"]').first()).toHaveAttribute("href", "tel:123");
    await expect(page.getByRole("main").locator('a[href="tel:112"]')).toHaveCount(0);
    await irA(page, "/buscar-persona?pais=MX");
    await expect(page.getByRole("main").locator('a[href^="tel:"]').first()).toHaveAttribute("href", "tel:911");
    await expect(page.getByText("No tenemos confirmado el número de emergencias")).toHaveCount(0);
  });

  test("/recursos fuera de Colombia conserva la lista y dice que es de Colombia", async ({ page }) => {
    await irA(page, "/recursos?pais=MX");
    await expect(page.getByText("Las líneas de esta lista son de Colombia.")).toBeVisible();
    await expect(page.getByRole("main").locator('a[href="tel:123"]').first()).toBeVisible();
  });

  test("con país extranjero, ninguna ruta pública presenta el 123 sin decir que es de Colombia", async ({ page, vigilante }) => {
    vigilante.permitirConsola(/status of 404/); // de /no-existe, que ES la pantalla a revisar.
    test.setTimeout(150_000);
    for (const ruta of RUTAS_CON_TEXTO) {
      await irA(page, `${ruta}${ruta.includes("?") ? "&" : "?"}pais=MX`);
      // Una ruta o bien rotula la página entera (aviso), o bien cada mención del 123 dice "Colombia".
      const sinRotulo = () =>
        page.evaluate(() => {
          if (document.querySelector("[data-aviso-colombia]")) return [];
          const textos: string[] = [];
          const arbol = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let nodo = arbol.nextNode(); nodo; nodo = arbol.nextNode()) {
            const padre = nodo.parentElement!;
            if (padre.closest("script, style, template, noscript") || !/\b123\b/.test(nodo.textContent ?? "")) continue;
            const bloque = padre.closest("p, li, h1, h2, h3, summary, label, div")?.textContent ?? "";
            if (!bloque.includes("Colombia")) textos.push(bloque.slice(0, 160));
          }
          return textos;
        });
      // Suave: una corrida enseña TODAS las rutas que faltan, no solo la primera.
      await expect.configure({ soft: true }).poll(sinRotulo, { message: ruta }).toEqual([]);
    }
  });

  test("'¿Estás en otro país?' con país ya elegido lo conserva y cierra el menú", async ({ page }) => {
    await irA(page, "/sos?pais=MX");
    await page.getByRole("banner").locator("summary").first().click();
    const otroPais = page.getByRole("banner").getByRole("link", { name: /Estás en otro país/ });
    await otroPais.click();
    await expect(page).toHaveURL(/elegir=pais&pais=MX/);
    await expect(otroPais).toBeHidden();
    await expect(page.getByText("El número para México está arriba")).toBeVisible();
    await expect(page.getByText("No tenemos confirmado el número de emergencias")).toHaveCount(0);
  });

  test("/sos/atrapado permite cambiar de país y volver a Colombia", async ({ page }) => {
    await irA(page, "/sos/atrapado");
    const cambiar = page.getByRole("main").locator("summary", { hasText: "¿No estás en Colombia?" });
    await cambiar.click();
    await page.getByRole("main").getByRole("link", { name: "México", exact: true }).click();
    await expect(page).toHaveURL(/pais=MX/);
    await expect(page.getByRole("main").locator('a[href="tel:911"]').first()).toBeVisible();
    // Con otro país elegido el desplegable lo nombra en vez de preguntar por Colombia.
    await page.getByRole("main").locator("summary", { hasText: "Números para México" }).click();
    await page.getByRole("main").getByRole("link", { name: "Colombia", exact: true }).click();
    await expect(page).toHaveURL(/\/sos\/atrapado$/);
  });

  test("/sos/atrapado abre la ubicación y la letra grande sin salir de la página", async ({ page }) => {
    await irA(page, "/sos/atrapado");
    const enPagina = page.getByRole("main").locator("a[data-en-pagina]");
    await expect(enPagina).not.toHaveCount(0);
    for (const enlace of await enPagina.all()) {
      await enlace.click();
      await expect(page).toHaveURL(/\/sos\/atrapado(#.*)?$/);
    }
  });

  test("/solicitar en demo: 4 pasos y detalle en 'Otra cosa'", async ({ page }) => {
    await irA(page, "/solicitar");
    await expect(page.getByText("Paso 1 de 4")).toBeVisible();
    const departamento = page.getByLabel("Departamento");
    const caldas = departamento.locator("option", { hasText: /^caldas$/i });
    await expect(caldas).toHaveCount(1);
    await departamento.selectOption((await caldas.getAttribute("value"))!);
    const municipio = page.getByLabel(/^Municipio/);
    if ((await municipio.evaluate((el) => el.tagName)) === "SELECT") {
      const manizales = municipio.locator("option", { hasText: /^manizales$/i });
      await municipio.selectOption((await manizales.getAttribute("value"))!);
    } else {
      await municipio.fill("Manizales");
      await page.getByRole("option", { name: /manizales/i }).first().click();
    }
    await page.getByRole("button", { name: "Siguiente" }).click();
    await page.getByText("Otra cosa", { exact: true }).click();
    await page.getByLabel(/Qué otra cosa necesitas/).fill("[Ejemplo] pañales");
    await expect(page.getByLabel(/Qué otra cosa necesitas/)).toHaveValue("[Ejemplo] pañales");
  });

  test("/solicitar escribiendo ofrece municipios de todo el país", async ({ page }) => {
    await irA(page, "/solicitar?modo=escribir");
    const departamentos = page.getByLabel(/^Departamento/);
    await expect(departamentos.locator("option")).toHaveCount(34);
  });
});
