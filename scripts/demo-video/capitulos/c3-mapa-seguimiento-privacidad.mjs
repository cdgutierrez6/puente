// @ts-check
/**
 * Capítulo 3: "Mapa y seguimiento sin exponer datos" (objetivo ~95 s).
 * Todo se graba en PRODUCCIÓN solo en lectura: no se envía nada, no hay sesión.
 * Reglas de este capítulo: sin dinero (Sponsors/apoyar ocultos) y sin números de emergencia
 * distintos del 123 en pantalla.
 */

/**
 * JS que corre ANTES de que la página pinte (initScript de la escena):
 *  - oculta cualquier enlace a Sponsors o /apoyar (el dinero va solo en el último capítulo);
 *  - quita del texto visible la lista "(o a Bomberos 119, Cruz Roja 132 o Defensa Civil 144)",
 *    porque en pantalla solo se muestra el 123. Solo se omite el paréntesis; el resto no se toca.
 */
const OCULTAR_DINERO_Y_LINEAS = `(() => {
  const css = 'a[href*="sponsors" i], a[href*="/apoyar"] { display: none !important; }';
  const quitar = (raiz) => {
    const it = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let n = it.nextNode(); n; n = it.nextNode()) {
      if (/\\(o a Bomberos[^)]*\\)/.test(n.nodeValue || '')) n.nodeValue = n.nodeValue.replace(/\\s*\\(o a Bomberos[^)]*\\)/, '');
    }
  };
  const montar = () => {
    const s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
    quitar(document.body);
    new MutationObserver(() => quitar(document.body)).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', montar); else montar();
})();`;

/**
 * Resalta con un recuadro el elemento más pequeño cuyo texto cumple `patron` (para que se lea qué se explica).
 * @param {import("playwright").Page} pagina
 * @param {string} patron fuente de una RegExp (sin banderas, se usa "i")
 */
async function resaltar(pagina, patron) {
  await pagina.evaluate((fuente) => {
    const re = new RegExp(fuente, "i");
    const candidatos = [...document.querySelectorAll("p, li, h2, h3, div")].filter(
      (el) => re.test(el.textContent ?? "") && ![...el.children].some((h) => re.test(h.textContent ?? "")),
    );
    const el = /** @type {HTMLElement | undefined} */ (candidatos[0]);
    if (el) {
      el.style.outline = "4px solid #2dd4bf";
      el.style.outlineOffset = "6px";
      el.style.borderRadius = "8px";
      // Latido del recuadro: llama la atención sobre lo que se explica y evita que una pantalla corta
      // (p. ej. "enlace inválido", que no se desplaza) quede como una imagen fija mientras dura la voz.
      el.animate(
        [{ boxShadow: "0 0 0 0 rgba(45,212,191,.85)" }, { boxShadow: "0 0 0 18px rgba(45,212,191,0)" }],
        { duration: 1100, iterations: Infinity },
      );
    }
  }, patron);
}

/**
 * Rótulo grande dentro de la página (la captura móvil es de 390 px de ancho: el texto de la página es
 * pequeño en el lienzo, así que lo esencial se repite aquí en letra grande). Reemplaza el anterior.
 * Va POR ENCIMA de la barra inferior de la app (bottom 76 px): así no tapa Ayuda / Mapa / Llamar.
 * @param {import("playwright").Page} pagina
 * @param {string} texto
 */
async function rotulo(pagina, texto) {
  await pagina.evaluate((t) => {
    document.getElementById("rotulo-video")?.remove();
    const r = document.createElement("div");
    r.id = "rotulo-video";
    r.textContent = t;
    r.style.cssText =
      "position:fixed;left:14px;right:14px;bottom:76px;z-index:2147483000;padding:9px 14px;border-radius:12px;background:#0b1220;color:#fff;border:3px solid #2dd4bf;font:700 19px/1.2 'Segoe UI',Arial,sans-serif;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.45)";
    document.body.appendChild(r);
  }, texto);
}

/**
 * Scroll LINEAL (velocidad constante, sin easing) hasta `y` de modo que llegue cuando la voz
 * alcance `fraccion`. Porqué: el QA mide la app píxel a píxel; una pantalla de app sin cambios más de
 * ~2-3 s es "video muerto". Un desplazamiento lento y continuo (>= ~45 px/s) mantiene la app viva
 * mientras se lee, y el easing de `ayudas.scrollSuave` deja casi quieto cada extremo del recorrido.
 * `y` se acota al máximo desplazable de la página.
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} ayudas
 * @param {number} t0 instante (Date.now) en que empezaron las acciones
 * @param {number} y destino de scrollY
 * @param {number} fraccion fracción (0-1) de la narración en la que debe llegar
 */
async function deslizarHasta(pagina, ayudas, t0, y, fraccion) {
  const ms = Math.max(300, fraccion * ayudas.duracionVoz * 1000 - (Date.now() - t0));
  await pagina.evaluate(
    ({ y, ms }) =>
      new Promise((fin) => {
        const max = document.documentElement.scrollHeight - innerHeight;
        const y0 = scrollY;
        const y1 = Math.min(Math.max(0, y), max);
        const t = performance.now();
        const paso = (/** @type {number} */ ahora) => {
          const p = Math.min(1, (ahora - t) / ms);
          scrollTo({ top: y0 + (y1 - y0) * p, behavior: "instant" });
          if (p < 1) requestAnimationFrame(paso);
          else fin(undefined);
        };
        requestAnimationFrame(paso);
      }),
    { y, ms },
  );
}

/**
 * scrollY al que el elemento más pequeño con ese texto queda a `margen` px del borde superior.
 * @param {import("playwright").Page} pagina
 * @param {string} patron fuente de RegExp (bandera "i")
 * @param {number} margen
 */
async function yDeTexto(pagina, patron, margen) {
  return pagina.evaluate(
    ({ fuente, margen }) => {
      const re = new RegExp(fuente, "i");
      const el = [...document.querySelectorAll("p, li, h2, h3, div")].find(
        (e) => re.test(e.textContent ?? "") && ![...e.children].some((h) => re.test(h.textContent ?? "")),
      );
      return el ? el.getBoundingClientRect().top + scrollY - margen : scrollY;
    },
    { fuente: patron, margen },
  );
}

/**
 * Desplaza el panel del menú de la app (absoluto, con scroll propio) hasta el final, en línea recta.
 * @param {import("playwright").Page} pagina
 * @param {number} ms
 */
async function deslizarMenu(pagina, ms) {
  await pagina.evaluate(
    (ms) =>
      new Promise((fin) => {
        const panel = [...document.querySelectorAll("details div")].find(
          (d) => getComputedStyle(d).overflowY === "auto" && d.scrollHeight > d.clientHeight,
        );
        if (!panel) return fin(undefined);
        const y1 = panel.scrollHeight - panel.clientHeight;
        const t = performance.now();
        const paso = (/** @type {number} */ ahora) => {
          const p = Math.min(1, (ahora - t) / ms);
          panel.scrollTop = y1 * p;
          if (p < 1) requestAnimationFrame(paso);
          else fin(undefined);
        };
        requestAnimationFrame(paso);
      }),
    ms,
  );
}

/** @param {number} ms */
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Mueve el mouse real (el cursor falso lo sigue) durante `ms` de tiempo REAL.
 * Porqué el reloj y no contar pasos: con la máquina cargada cada mouse.move tarda mucho más que su pausa de
 * 16 ms y un trazo "de 1,4 s" por pasos se alargaba hasta 10 s, desfasando el resto de la escena de la voz
 * (grabación 8,5 s más larga que la narración). Ver también llevarCursor.
 * @param {import("playwright").Page} pagina
 * @param {{x: number, y: number}} desde
 * @param {{x: number, y: number}} hasta
 * @param {number} ms
 */
async function moverRaton(pagina, desde, hasta, ms) {
  const ini = Date.now();
  for (let p = 0; p < 1; ) {
    p = Math.min(1, (Date.now() - ini) / Math.max(1, ms));
    await pagina.mouse.move(desde.x + (hasta.x - desde.x) * p, desde.y + (hasta.y - desde.y) * p);
    await dormir(16);
  }
}

/**
 * Arrastra el mapa (pan) para que se vea que es un mapa vivo. Solo lectura: no cambia ningún dato.
 * @param {import("playwright").Page} pagina
 * @param {number} ms
 */
async function arrastrarMapa(pagina, ms) {
  const caja = await pagina.locator(".maplibregl-canvas").first().boundingBox();
  if (!caja) throw new Error("Capítulo 3: no se encontró el lienzo del mapa; la narración afirma que el mapa se mueve.");
  const a = { x: caja.x + caja.width * 0.7, y: caja.y + caja.height * 0.35 };
  const b = { x: caja.x + caja.width * 0.35, y: caja.y + caja.height * 0.6 };
  await moverRaton(pagina, a, a, 16);
  await pagina.mouse.down();
  await moverRaton(pagina, a, b, ms);
  await pagina.mouse.up();
}

/**
 * Pulsa un control del mapa (acercar / alejar) con el cursor visible. Solo cambia el zoom de la vista.
 * @param {import("playwright").Page} pagina
 * @param {string} selector
 */
async function pulsarControlMapa(pagina, selector) {
  const caja = await pagina.locator(selector).first().boundingBox();
  if (!caja) throw new Error(`Capítulo 3: no se encontró el control del mapa "${selector}"; la narración afirma que se usa.`);
  const destino = { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
  await moverRaton(pagina, { x: destino.x - 90, y: destino.y + 60 }, destino, 600);
  await pagina.mouse.down();
  await dormir(90);
  await pagina.mouse.up();
}

/** Aparta el cursor al margen derecho para que no tape el texto que se está leyendo. */
async function aparcarCursor(pagina) {
  await pagina.mouse.move(380, 470, { steps: 12 });
}

/**
 * Lleva el cursor a `destino` en `ms` de tiempo REAL (la posición sale del reloj, no de contar pasos:
 * cada mouse.move tarda más que su pausa y un trazo por pasos se alarga hasta 3 veces).
 * @param {import("playwright").Page} pagina
 * @param {{x: number, y: number}} desde
 * @param {{x: number, y: number}} destino
 * @param {number} ms
 */
async function llevarCursor(pagina, desde, destino, ms) {
  const ini = Date.now();
  for (let p = 0; p < 1; ) {
    p = Math.min(1, (Date.now() - ini) / ms);
    await pagina.mouse.move(desde.x + (destino.x - desde.x) * p, desde.y + (destino.y - desde.y) * p);
    await dormir(16);
  }
}

/**
 * Centro de un control de la app localizado por su texto (botón, enlace o texto), sin desplazar la página.
 * @param {import("playwright").Page} pagina
 * @param {RegExp} nombre
 */
async function centroDe(pagina, nombre) {
  const loc = pagina.getByRole("button", { name: nombre }).or(pagina.getByRole("link", { name: nombre })).or(pagina.getByText(nombre)).first();
  const caja = await loc.boundingBox();
  return caja ? { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 } : null;
}

/**
 * Como `centroDe`, pero falla ruidosamente si el control no está. Porqué: si un paso que sostiene la narración se
 * salta en silencio, el video queda afirmando en presente algo que no se ve. Mejor que la grabación se caiga.
 * @param {import("playwright").Page} pagina
 * @param {RegExp} nombre
 */
async function centroObligatorio(pagina, nombre) {
  const centro = await centroDe(pagina, nombre);
  if (!centro) throw new Error(`Capítulo 3: no se encontró el control ${nombre} en ${pagina.url()}; el video quedaría sin respaldo visual.`);
  return centro;
}

/**
 * Recorre el panel del menú de ida y vuelta (tramos lineales de ~900 ms) hasta `fraccion` de la voz.
 * Porqué ida y vuelta: el panel solo se desplaza ~100 px; en una sola pasada lenta (~25 px/s) el QA lo midió como
 * imagen quieta. Tramos rápidos (>100 px/s) mantienen movimiento real mientras la voz sigue hablando.
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} ayudas
 * @param {number} t0 instante (Date.now) en que empezaron las acciones
 * @param {number} fraccion
 */
async function recorrerMenu(pagina, ayudas, t0, fraccion) {
  for (let abajo = true; ; abajo = !abajo) {
    const restante = fraccion * ayudas.duracionVoz * 1000 - (Date.now() - t0);
    if (restante < 300) return;
    await pagina.evaluate(
      ({ abajo, ms }) =>
        new Promise((fin) => {
          const panel = [...document.querySelectorAll("details div")].find(
            (d) => getComputedStyle(d).overflowY === "auto" && d.scrollHeight > d.clientHeight,
          );
          if (!panel) return fin(undefined);
          const max = panel.scrollHeight - panel.clientHeight;
          const y0 = panel.scrollTop;
          const y1 = abajo ? max : 0;
          const t = performance.now();
          const paso = (/** @type {number} */ ahora) => {
            const p = Math.min(1, (ahora - t) / ms);
            panel.scrollTop = y0 + (y1 - y0) * p;
            if (p < 1) requestAnimationFrame(paso);
            else fin(undefined);
          };
          requestAnimationFrame(paso);
        }),
      { abajo, ms: Math.min(900, restante) },
    );
  }
}

/** Rincón vacío bajo el aviso de "enlace inválido": el cursor espera ahí y no tapa ninguna palabra. */
const RINCON_VACIO = { x: 350, y: 560 };

/**
 * Abre el menú real de la app con un clic del mouse y quita el rótulo (taparía el panel).
 * Porqué existe: la pantalla "enlace inválido" es una tarjeta que no se desplaza. El QA mide la app píxel a
 * píxel y marcó 4,5 s de imagen quieta; un rótulo o un cursor no bastan (cambian muy pocos píxeles). Lo que sí
 * mantiene viva la app es movimiento real: el panel del menú que se desliza y la navegación a otra página.
 * Regla de este tramo: ninguna pantalla de aviso dura más de ~2,5 s seguidos.
 * @param {import("playwright").Page} pagina
 * @param {{x: number, y: number}} desde posición actual del cursor
 * @returns {Promise<{x: number, y: number}>} posición final del cursor
 */
async function abrirMenu(pagina, desde) {
  const menu = await centroObligatorio(pagina, /^\s*Menú\s*$/);
  await llevarCursor(pagina, desde, menu, 500);
  await pagina.mouse.down();
  await dormir(90);
  await pagina.mouse.up();
  await dormir(200);
  await pagina.evaluate(() => document.getElementById("rotulo-video")?.remove());
  return menu;
}

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c3-mapa-seguimiento-privacidad",
  titulo: "Mapa y seguimiento sin exponer datos",
  // Se declara en el .descripcion.txt: solo lo que ESTE capítulo tapa de verdad.
  oculta: ["enlaces de apoyo y de Sponsors", "la lista de números de emergencia secundarios en el texto"],
  // Regla de ritmo de TODAS las escenas de app de este capítulo: la app cambia al menos cada ~2 s
  // (scroll lineal, mapa que se arrastra, menú que se abre, rótulos); nunca una pantalla quieta.
  escenas: [
    {
      tipo: "movil",
      ruta: "/mapa",
      initScript: OCULTAR_DINERO_Y_LINEAS,
      // Fracciones de la voz (por caracteres): frases 1-2 (sin datos reales + por zonas) hasta 0,32; niveles hasta 0,54;
      // regla de privacidad hasta 0,93; "k-anonimato" cierra.
      acciones: async (pagina, ayudas) => {
        const t0 = Date.now();
        await ayudas.esperar(500);
        await rotulo(pagina, "Riesgo para la vida ahora: llama al 123");
        await deslizarHasta(pagina, ayudas, t0, 330, 0.07); // el mapa sube y ocupa la pantalla
        await arrastrarMapa(pagina, 1400); // el mapa es una vista por zonas
        await pulsarControlMapa(pagina, ".maplibregl-ctrl-zoom-in");
        await ayudas.hastaFraccionDeVoz(0.2);
        await pulsarControlMapa(pagina, ".maplibregl-ctrl-zoom-out");
        await aparcarCursor(pagina);
        // La voz dice los niveles: la leyenda "Cómo leer el mapa" sube justo entonces.
        await deslizarHasta(pagina, ayudas, t0, await yDeTexto(pagina, "Cómo leer el mapa", 150), 0.42);
        const yRegla = await yDeTexto(pagina, "Solo se muestran zonas con al menos 5 solicitudes", 330);
        await deslizarHasta(pagina, ayudas, t0, yRegla, 0.6); // lee la leyenda sin detenerse
        await resaltar(pagina, "Solo se muestran zonas con al menos 5 solicitudes");
        await rotulo(pagina, "Solo se muestran zonas con 5 solicitudes o más");
        await deslizarHasta(pagina, ayudas, t0, yRegla + 300, 0.78); // la tabla de zonas: todas con 5 o más
        await rotulo(pagina, "En la tabla, cada zona tiene 5 solicitudes o más");
        await deslizarHasta(pagina, ayudas, t0, yRegla + 480, 0.9);
        await rotulo(pagina, "Todo lo que ves son datos de ejemplo");
        await deslizarHasta(pagina, ayudas, t0, 0, 0.98); // arriba: el aviso "Datos de ejemplo"
      },
      narracion:
        "Si hay riesgo para la vida ahora, llama al 123. Este es el mapa, con datos de ejemplo: todavía no atiende emergencias reales. Muestra dónde hay solicitudes, por zonas y nunca por personas. Cada zona tiene un nivel: crítica, alta demanda o activa, y un total de solicitudes. La página explica una regla de privacidad: solo muestra una zona si tiene al menos cinco solicitudes, para que sea más difícil identificar a alguien. Eso se llama ka anonimato.",
      // La voz lee "ka anonimato" (con guion el sintetizador puede deletrear la k); el subtítulo conserva la grafía correcta.
      subtitulo:
        "Si hay riesgo para la vida ahora, llama al 123. Este es el mapa, con datos de ejemplo: todavía no atiende emergencias reales. Muestra dónde hay solicitudes, por zonas y nunca por personas. Cada zona tiene un nivel: crítica, alta demanda o activa, y un total de solicitudes. La página explica una regla de privacidad: solo muestra una zona si tiene al menos cinco solicitudes, para que sea más difícil identificar a alguien. Eso se llama k-anonimato.",
    },
    {
      tipo: "movil",
      ruta: "/mapa",
      initScript: OCULTAR_DINERO_Y_LINEAS,
      acciones: async (pagina, ayudas) => {
        const t0 = Date.now();
        // Cursor a "Lista" con trazo de tiempo real (clicPorTexto mueve por pasos y, con la máquina cargada,
        // dejaba la pantalla quieta casi 3 s al empezar la escena).
        const lista = await centroObligatorio(pagina, /^\s*Lista\s*$/);
        await llevarCursor(pagina, { x: 380, y: 470 }, lista, 500);
        await pagina.mouse.down();
        await dormir(90);
        await pagina.mouse.up();
        await dormir(300);
        await aparcarCursor(pagina);
        await rotulo(pagina, "De la zona más crítica a la menos crítica");
        // Scroll lineal por toda la lista mientras dura la voz (la tabla entera cabe en el recorrido).
        const hasta = deslizarHasta(pagina, ayudas, t0, 2000, 0.96);
        // "Es la misma información..." empieza hacia el 45 % de la voz: el rótulo anterior ya no aplica.
        await ayudas.hastaFraccionDeVoz(0.45);
        await rotulo(pagina, "La misma información, sin necesidad del mapa");
        await ayudas.hastaFraccionDeVoz(0.78);
        await rotulo(pagina, "Sin nombres, sin teléfonos, sin direcciones");
        await hasta;
      },
      narracion:
        "También hay una vista en lista, de la zona más crítica a la menos crítica, con sus solicitudes activas. Es la misma información, pensada para quien no puede usar un mapa. Sin nombres, sin teléfonos, sin direcciones.",
    },
    {
      // Escena 3: "quien pida ayuda" se ve en el flujo real de pedir ayuda (/solicitar), que sí se desplaza.
      // El enlace en sí no se puede enseñar: no existe ninguno porque hoy no se guarda nada (escena 4).
      tipo: "movil",
      ruta: "/solicitar",
      initScript: OCULTAR_DINERO_Y_LINEAS,
      acciones: async (pagina, ayudas) => {
        const t0 = Date.now();
        await pagina.mouse.move(RINCON_VACIO.x, RINCON_VACIO.y);
        await ayudas.esperar(300);
        await rotulo(pagina, "Enlace personal: hecho en el código, apagado aquí");
        await deslizarHasta(pagina, ayudas, t0, 340, 0.97);
      },
      narracion: "Quien pida ayuda recibiría un enlace personal para ver cómo va su caso, sin crear cuenta.",
    },
    {
      // Escena 4: aviso (<= ~2,5 s quieto) y luego el menú real deslizándose; ver abrirMenu.
      tipo: "movil",
      ruta: "/seguimiento/ejemplo",
      initScript: OCULTAR_DINERO_Y_LINEAS,
      acciones: async (pagina, ayudas) => {
        const t0 = Date.now();
        await pagina.mouse.move(RINCON_VACIO.x, RINCON_VACIO.y);
        await resaltar(pagina, "Este enlace de seguimiento no es válido");
        await rotulo(pagina, "Hoy no se guarda ninguna solicitud");
        await ayudas.hastaFraccionDeVoz(0.2);
        await abrirMenu(pagina, RINCON_VACIO);
        await recorrerMenu(pagina, ayudas, t0, 0.97);
      },
      narracion:
        "Ese enlace está hecho en el código, pero hoy, aquí, no se guarda ninguna solicitud, así que nadie lo recibe.",
    },
    {
      // Escena 5: aviso -> menú -> clic real en "Privacidad y confianza" (la página cambia de verdad al final).
      tipo: "movil",
      ruta: "/seguimiento/ejemplo",
      initScript: OCULTAR_DINERO_Y_LINEAS,
      acciones: async (pagina, ayudas) => {
        const t0 = Date.now();
        await pagina.mouse.move(RINCON_VACIO.x, RINCON_VACIO.y);
        await resaltar(pagina, "Este enlace de seguimiento no es válido");
        await rotulo(pagina, "Aquí solo hay un aviso y el número de emergencias: 123");
        // Cursor a "Llamar" (el aviso manda al número de emergencias); solo se apunta, no se pulsa.
        const llamar = await centroObligatorio(pagina, /^\s*Llamar\s*$/);
        await llevarCursor(pagina, RINCON_VACIO, llamar, 1000);
        await ayudas.hastaFraccionDeVoz(0.2);
        await abrirMenu(pagina, llamar);
        await recorrerMenu(pagina, ayudas, t0, 0.6);
        await deslizarMenu(pagina, 400); // termina abajo: ahí está "Privacidad y confianza"
        // La voz dice que la página de privacidad se abre desde el menú: se abre de verdad.
        const menu = await centroObligatorio(pagina, /^\s*Menú\s*$/);
        const priv = await centroObligatorio(pagina, /^\s*Privacidad y confianza\s*$/);
        // Sin espera antes del clic: el menú quieto con el cursor encima ya sumaba 3,5 s de imagen fija.
        await llevarCursor(pagina, menu, priv, 400);
        await pagina.mouse.down();
        await dormir(90);
        await pagina.mouse.up();
        await pagina.waitForURL(/\/confianza(?:[/?#]|$)/, { timeout: 5000 }).catch(() => undefined);
        await pagina.waitForLoadState("load").catch(() => undefined);
        if (!/\/confianza(?:[/?#]|$)/.test(pagina.url())) {
          throw new Error(`Capítulo 3: el clic en "Privacidad y confianza" no llevó a /confianza (URL: ${pagina.url()}).`);
        }
        // Ya en la página de privacidad, un desplazamiento suave hasta el final de la escena.
        await deslizarHasta(pagina, ayudas, t0, 220, 0.98);
        await ayudas.hastaFraccionDeVoz(0.98);
      },
      narracion:
        "Sin un enlace válido, esta página solo avisa y manda al número de emergencias, el 123. La página de privacidad y confianza se abre desde el menú.",
    },
    {
      tipo: "movil",
      ruta: "/confianza",
      initScript: OCULTAR_DINERO_Y_LINEAS,
      acciones: async (pagina, ayudas) => {
        const t0 = Date.now();
        await aparcarCursor(pagina);
        await deslizarHasta(pagina, ayudas, t0, 300, 0.2); // encabezado "Privacidad y confianza"
        await resaltar(pagina, "El contacto de una víctima solo se revela");
        await rotulo(pagina, "Diseño: teléfono y dirección solo para quien toma el caso, con registro de cada acceso");
        // Un solo recorrido lento: el párrafo del contacto sigue a la vista mientras se dicen el acceso auditado y el habeas data.
        const lento = deslizarHasta(pagina, ayudas, t0, 800, 0.78);
        await ayudas.hastaFraccionDeVoz(0.5);
        await rotulo(pagina, "La página dice: datos conforme a la Ley 1581 de 2012 (habeas data)");
        await lento;
        await rotulo(pagina, "Aún no hay casos reales");
        await deslizarHasta(pagina, ayudas, t0, await yDeTexto(pagina, "Esta versión no recibe datos reales", 250), 0.97);
      },
      narracion:
        "Esta página explica cómo está diseñada la privacidad. El teléfono y la dirección solo los vería quien toma el caso, y cada acceso quedaría registrado: quién lo vio y cuándo. La página dice que los datos se tratan conforme a la ley colombiana de habeas data. Todavía no hay casos reales con los que probarlo.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Importante",
        titulo: "Hoy: cero personas reales",
        puntos: ["Todo lo que viste es de ejemplo", "Proyecto completo, sin datos reales"],
        pie: "Voz sintética · Proyecto completo, sin datos reales",
      },
      narracion:
        "Una aclaración honesta: hoy no hay personas reales usando Puente. Todo lo que viste es de ejemplo. Es el proyecto completo, sin datos reales, y todavía no atiende emergencias.",
    },
  ],
};

export default capitulo;
