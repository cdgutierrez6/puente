// @ts-check
/**
 * Capítulo 1: "Qué es Puente y para quién". Única fuente de verdad del video c1-que-es-puente.
 * Público: personas, empresas y posibles patrocinadores que no conocen el proyecto.
 * Dinero: NO se muestra ni se menciona aquí (se ocultan los enlaces a Sponsors y a /apoyar).
 * Producción: solo lectura; no se envía ningún formulario ni se inicia sesión.
 */

/** CSS inyectado en cada escena en vivo: oculta cualquier enlace a donaciones/apoyo (el dinero va solo en el último capítulo). */
const CSS_SIN_DINERO = "a[href*='sponsors'], a[href*='/apoyar'] { display: none !important; }";

/**
 * @param {import("playwright").Page} pagina
 */
async function ocultarDinero(pagina) {
  await pagina.addStyleTag({ content: CSS_SIN_DINERO });
}

/**
 * Lleva un encabezado (h1-h3) con ese texto exacto a `margen` px del borde superior, con scroll suave.
 * Se busca por encabezado y no por texto libre para no caer en el menú oculto ni en párrafos.
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} ayudas
 * @param {string} texto
 * @param {{ margen?: number, ms?: number }} [opciones]
 */
async function scrollAEncabezado(pagina, ayudas, texto, { margen = 110, ms = 1800 } = {}) {
  const delta = await pagina.evaluate(
    ({ texto, margen }) => {
      const h = [...document.querySelectorAll("h1,h2,h3")].find((e) => (e.textContent ?? "").trim() === texto);
      if (!h) return null;
      return h.getBoundingClientRect().top - margen;
    },
    { texto, margen },
  );
  if (delta === null) throw new Error(`No encontré el encabezado "${texto}" en ${pagina.url()}`);
  await ayudas.scrollSuave(delta, ms);
}


/**
 * Deriva lenta y lineal (px por segundo constantes) en lugar de una espera quieta: la pantalla de la app
 * nunca queda congelada más de ~1 s mientras la voz explica (el QA mide congelado con ffmpeg freezedetect).
 * Lineal y no ease-in-out: el easing deja la velocidad en ~0 en los extremos y reaparecería un tramo quieto.
 * @param {import("playwright").Page} pagina
 * @param {number} px desplazamiento total (positivo = abajo)
 * @param {number} ms duración
 */
async function derivar(pagina, px, ms) {
  await pagina.evaluate(
    ({ px, ms }) =>
      new Promise((fin) => {
        const y0 = window.scrollY;
        const t0 = performance.now();
        const paso = (/** @type {number} */ t) => {
          const p = Math.min(1, (t - t0) / ms);
          window.scrollTo({ top: y0 + px * p, behavior: "instant" });
          if (p < 1) requestAnimationFrame(paso);
          else fin(undefined);
        };
        requestAnimationFrame(paso);
      }),
    { px, ms },
  );
}

/**
 * Rellena con deriva continua el tiempo que falta hasta que la voz cumple `fraccion` de su duración.
 * Por qué: la voz sigue hablando después de la última acción y la captura quedaba quieta (>3 s = se pierde la audiencia).
 * Alterna abajo/arriba en tramos de ~1,5 s para no salirse de la página ni dejar velocidad cero.
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} ayudas
 * @param {number} fraccion 0-1 de la duración de la voz
 * @param {number} [minimoMs] deriva mínima aunque la fracción ya haya pasado: con la máquina cargada las acciones
 *   previas (mover el mouse, clic) se atrasan y sin este piso la escena terminaba antes que la voz y la captura quedaba quieta
 * @param {number} [pxPorTramo]
 */
async function derivarHasta(pagina, ayudas, fraccion, minimoMs = 0, pxPorTramo = 26) {
  const finMs = Date.now() + Math.max(minimoMs, fraccion * ayudas.duracionVoz * 1000 - (Date.now() - t0Escena(ayudas)));
  let signo = 1;
  while (Date.now() < finMs - 200) {
    await derivar(pagina, signo * pxPorTramo, Math.min(1500, finMs - Date.now()));
    signo = -signo;
  }
}

/** @type {WeakMap<object, number>} */
const inicios = new WeakMap();
/** Marca el inicio de las acciones de una escena (para medir cuánto de la voz ya pasó). @param {import("../lib/ayudas.mjs").Ayudas} ayudas */
function marcarInicio(ayudas) {
  inicios.set(ayudas, Date.now());
}
/** @param {import("../lib/ayudas.mjs").Ayudas} ayudas */
function t0Escena(ayudas) {
  return inicios.get(ayudas) ?? Date.now();
}

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c1-que-es-puente",
  titulo: "Qué es Puente y para quién",
  // Se declara en el .descripcion.txt: solo lo que ESTE capítulo tapa de verdad.
  oculta: ["enlaces de apoyo y de Sponsors"],
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Presentación",
        titulo: "Puente",
        puntos: ["Si hay riesgo para la vida, llama al 123", "Coordinar la ayuda cuando hay un desastre"],
        pie: "Voz sintética · Datos de ejemplo",
      },
      narracion: "Si hay riesgo para la vida, llama al 123. Puente es una demostración técnica de una herramienta pensada para coordinar la ayuda cuando ocurre un desastre en Colombia. Esta presentación usa una voz sintética.",
    },
    {
      // Narración ~18 s: 12,5 s sobre la advertencia (franja fija arriba) y luego el scroll a la idea central.
      tipo: "movil",
      ruta: "/",
      acciones: async (pagina, ayudas) => {
        await ocultarDinero(pagina);
        await derivar(pagina, 36, 3000); // banner DEMO y franja "Llama al 123"
        await ayudas.scrollSuave(70, 6500); // movimiento lento: la franja sigue a la vista
        await derivar(pagina, 28, 2300);
        await ayudas.scrollSuave(260, 2200); // "Y debajo, la idea central": titular
        await derivar(pagina, 60, 4500);
      },
      narracion:
        "Esta es la página de inicio. Lo primero es una advertencia: si hay riesgo para la vida, llama al 123, la línea de emergencias en Colombia. Puente no reemplaza esas líneas. Y debajo, la idea central: conectar a quien necesita ayuda con quien puede darla.",
    },
    {
      // Narración ~27 s; el scroll sigue el ritmo de la voz para que no haya tramos mudos ni pantalla sin explicar.
      tipo: "movil",
      ruta: "/",
      acciones: async (pagina, ayudas) => {
        await ocultarDinero(pagina);
        await derivar(pagina, 20, 1000);
        await scrollAEncabezado(pagina, ayudas, "Cómo funciona", { ms: 2600 });
        await derivar(pagina, 70, 4600); // paso 1
        await ayudas.scrollSuave(210, 2400); // pasos 2 y 3
        await derivar(pagina, 110, 6200);
        await scrollAEncabezado(pagina, ayudas, "Por qué puedes confiar", { ms: 2400 });
        await derivar(pagina, 40, 2500);
        await ayudas.scrollSuave(170, 1800); // tarjeta "Tu contacto no es público"
        await derivar(pagina, 70, 3500);
      },
      narracion:
        "Así está pensado: tres pasos. Primero, cuentas qué necesitas y en qué municipio estás, sin crear cuenta. Segundo, un coordinador verificado toma tu caso; así está pensado, y la demostración solo trae uno de ejemplo. Tercero, recibirías un enlace privado para seguirlo; la demostración no lo genera. Y por diseño, tu teléfono y tu dirección solo los vería quien toma tu caso, con cada acceso registrado. Todo eso, con datos de ejemplo.",
    },
    {
      tipo: "movil",
      ruta: "/demo",
      // La voz dura ~25 s: cada acción se ata a la frase que la nombra y el resto es deriva continua (sin captura quieta).
      acciones: async (pagina, ayudas) => {
        marcarInicio(ayudas);
        await ocultarDinero(pagina);
        await derivar(pagina, 40, 3500); // "Todo lo que ves aquí es una demostración con datos de ejemplo"
        await scrollAEncabezado(pagina, ayudas, "Recorre Puente en 60 segundos", { margen: 90, ms: 2000 });
        await ayudas.scrollSuave(120, 1200); // deja a la vista el paso y los botones
        await derivarHasta(pagina, ayudas, 0.72, 800); // paso 1 "Pide ayuda" a la vista: recorrido, formulario con toques y aviso de no escribir datos reales
        await ayudas.clicPorTexto("Siguiente", { esperaDespues: 100 }); // "avanzas con el botón Siguiente"
        await derivarHasta(pagina, ayudas, 0.85, 1500);
        await ayudas.clicPorTexto("Siguiente", { esperaDespues: 100 });
        await derivarHasta(pagina, ayudas, 0.93, 1500);
        await ayudas.clicPorTexto("Siguiente", { esperaDespues: 100 }); // "El panel de organizaciones lo verás en otro video"
        await derivarHasta(pagina, ayudas, 0.99, 1500);
      },
      narracion:
        "Todo lo que ves aquí es una demostración con datos de ejemplo. Hay un recorrido de sesenta segundos, en cinco pasos. El primero es pedir ayuda: el formulario está pensado para llenarse casi todo con toques, y lo ves en el siguiente video. En la demostración no se guarda nada, así que no escribas datos reales. Avanzas con el botón Siguiente. El panel de organizaciones lo verás en otro video.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Hoy",
        titulo: "Código abierto",
        puntos: ["Licencia AGPL-3.0", "Código abierto con protección contra clones cerrados", "Hoy lo mantiene una sola persona"],
        pie: "Voz sintética · Datos de ejemplo",
      },
      // Las letras van ESCRITAS con comas ("A, G, P, L") y tras una palabra que acaba en consonante: tras una palabra en -a
      // la voz funde la "A" y se oye "GPL" (licencia distinta de la real, AGPL-3.0). El subtítulo conserva la sigla.
      narracion:
        "Puente es de código abierto. Su licencia lleva por nombre las letras A, G, P, L, y protege contra clones cerrados. Hoy lo mantiene una sola persona.",
      subtitulo:
        "Puente es de código abierto. Su licencia, AGPL, protege contra clones cerrados. Hoy lo mantiene una sola persona.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Hoy",
        titulo: "Qué es Puente hoy",
        puntos: ["Una demostración con datos de ejemplo", "En camino a un piloto: todavía no lo es", "No hay organizaciones aliadas ni personas reales usándolo"],
        pie: "Voz sintética · Datos de ejemplo",
      },
      narracion:
        "Puente está en camino a un piloto, pero todavía no lo es: no hay organizaciones aliadas ni personas reales usándolo. En los siguientes videos ves qué hay hoy, cómo se usa y qué falta.",
    },
  ],
};

export default capitulo;
