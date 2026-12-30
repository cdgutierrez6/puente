// @ts-check
/**
 * Capítulo 2: Pedir ayuda (SOS, modo atrapado, atrapado cerca y solicitud).
 * Reglas: la llamada al 123 va primero; no hay dinero en este capítulo; nada se envía en producción.
 * Se verificó cada pantalla en producción el 2026-12-17; si cambian los textos, ajusta la narración.
 *
 * Auditoría de narración (cada frase en presente tiene que verse en ESA escena):
 *  - /sos: botón de llamar; las tres frases "no reemplaza / no puede asegurar / todavía no recibe" y el
 *    bloque "Avisar a alguien de confianza" (con su nota del permiso de ubicación) salen en pantalla.
 *  - /sos/atrapado: calma + mensaje de texto, lista "Haz esto ahora", "Texto provisional", opciones de
 *    "¿Dónde estás?" y la nota de que la página todavía no se guarda.
 *  - /sos/cerca: se pulsa "No, estoy lejos" para que se vea "No vayas por tu cuenta" y "Reúne estos datos".
 *  - /solicitar: país, departamento y municipio y las necesidades se eligen en pantalla; no se envía nada.
 *  - Lo que no existe (recibir avisos de peligro, personas de turno) se dice como diseño o "aún no existe".
 *
 * Sincronía: las acciones se anclan a la frase que se está diciendo (`alDecir`), no a milisegundos fijos,
 * así un cambio de texto o de voz no desfasa la pantalla.
 */

/**
 * Oculta lo que no debe verse: las líneas 119/132/144 (solo queda el 123), y cualquier enlace a
 * apoyo/Sponsors (el dinero solo se menciona en el último capítulo).
 */
const CSS_SIN_OTROS_NUMEROS = `
a[href^="tel:119"], a[href^="tel:132"], a[href^="tel:144"],
li:has(> a[href^="tel:119"]), li:has(> a[href^="tel:132"]), li:has(> a[href^="tel:144"]),
a[href*="sponsors"], a[href*="/apoyar"] { display: none !important; }
`;

/**
 * Segundo de la voz en que llega `fragmento` (posición relativa en el texto x duración de la narración).
 * Falla si el fragmento no está: así un cambio de narración no deja la acción esperando al azar.
 * @param {import("../lib/ayudas.mjs").Ayudas} a
 * @param {string} narracion
 * @param {string} fragmento
 */
function segundoDe(a, narracion, fragmento) {
  const i = narracion.indexOf(fragmento);
  if (i < 0) throw new Error(`segundoDe: "${fragmento}" no está en la narración de la escena`);
  return (i / narracion.length) * a.duracionVoz;
}

/**
 * Y (en el documento) del centro del último elemento pequeño que contiene `texto`, o -1 si no existe.
 * Se evalúa en la página: es la única forma de saber cuánto hay que desplazar.
 * @param {import("playwright").Page} pagina
 * @param {string} texto
 */
function yDelTexto(pagina, texto) {
  return pagina.evaluate((f) => {
    const cand = [...document.querySelectorAll("h1, h2, h3, p, li, small, button, a, label, div")].filter(
      (e) => e.children.length < 3 && (e.textContent ?? "").includes(f),
    );
    const el = cand.at(-1);
    if (!el) return -1;
    const r = el.getBoundingClientRect();
    return r.top + window.scrollY + r.height / 2;
  }, texto);
}

/** Scroll de la página para que el texto quede a ~40 % de la pantalla (acotado al largo real de la página). */
async function scrollNecesario(pagina, texto) {
  const y = await yDelTexto(pagina, texto);
  if (y < 0) throw new Error(`scroll: no se encontró "${texto}" en la pantalla`);
  return pagina.evaluate((yc) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(max, yc - window.innerHeight * 0.4)) - window.scrollY;
  }, y);
}

/**
 * Deja la página ya desplazada a `texto` SIN que se vea (se usa en `preparar`): así una escena
 * arranca donde terminó la anterior de la misma pantalla y el corte se siente continuo.
 * @param {import("playwright").Page} pagina
 * @param {string} texto
 */
async function colocarEn(pagina, texto) {
  const dy = await scrollNecesario(pagina, texto);
  await pagina.evaluate((d) => window.scrollBy({ top: d, behavior: "instant" }), dy);
}

/**
 * Desplazamiento LINEAL (velocidad constante) hasta `texto`, calculado para llegar justo en el segundo
 * `llegaEnS` de la voz. Por qué lineal: el scroll con aceleración se queda casi quieto al arrancar y al
 * frenar, y una pantalla quieta más de 3 s se ve como un video colgado. Avisa si va demasiado lento.
 * @param {import("playwright").Page} pagina
 * @param {{ t0: number }} reloj
 * @param {string} texto
 * @param {number} llegaEnS
 */
async function recorrerHasta(pagina, reloj, texto, llegaEnS) {
  const dy = await scrollNecesario(pagina, texto);
  const ms = Math.max(600, llegaEnS * 1000 - (Date.now() - reloj.t0));
  const pxPorS = (Math.abs(dy) / ms) * 1000;
  if (process.env.DEMO_VIDEO_DEBUG) console.log(`    scroll -> "${texto.slice(0, 40)}": ${Math.round(dy)} px en ${(ms / 1000).toFixed(1)} s (${pxPorS.toFixed(0)} px/s)`);
  await pagina.evaluate(
    ({ dy, ms }) =>
      new Promise((fin) => {
        const y0 = window.scrollY;
        const t0 = performance.now();
        const paso = (/** @type {number} */ t) => {
          const p = Math.min(1, (t - t0) / ms);
          window.scrollTo({ top: y0 + dy * p, behavior: "instant" });
          if (p < 1) requestAnimationFrame(paso);
          else fin(undefined);
        };
        requestAnimationFrame(paso);
      }),
    { dy, ms },
  );
}

/**
 * Recuadro de resalte sobre el elemento cuyo texto coincide (no cambia el diseño: usa outline).
 * Solo hay UN resalte a la vez: al pasar al siguiente se quita el anterior. Por qué: en pantallas
 * cortas (SOS, atrapado) no hay scroll que mover, y un resalte que va saltando con la frase que se
 * dice es lo que mantiene la imagen viva y le indica al espectador dónde mirar.
 * @param {import("playwright").Page} pagina
 * @param {string} fragmento
 */
async function resaltar(pagina, fragmento) {
  await pagina.evaluate((f) => {
    for (const previo of document.querySelectorAll("[data-demo-resalte]")) {
      if (previo instanceof HTMLElement) {
        previo.style.outline = "";
        previo.style.outlineOffset = "";
        previo.removeAttribute("data-demo-resalte");
      }
    }
    const candidatos = [...document.querySelectorAll("p, li, small, div, button, a, h2, h3, label, span")].filter(
      (e) => e.children.length < 3 && (e.textContent ?? "").includes(f),
    );
    const el = candidatos.at(-1);
    if (el instanceof HTMLElement) {
      el.setAttribute("data-demo-resalte", "1");
      el.style.outline = "4px solid #2dd4bf";
      el.style.outlineOffset = "6px";
      el.style.borderRadius = "6px";
    }
  }, fragmento);
}

/**
 * @typedef {object} Paso
 * @property {string | number} en frase de la narración (se actúa justo ANTES de decirla) o fracción 0..1 de la voz
 * @property {string} [resalta] texto de la pantalla que se enmarca
 * @property {string | null} [mueve] texto sobre el que va el cursor (por defecto, `resalta`; null = no mover)
 */

/**
 * Guion de una escena: el resalte y el cursor saltan de elemento en elemento SINCRONIZADOS con la frase
 * que la voz está diciendo. Es la respuesta al "pantalla quieta más de 3 s": en una pantalla corta el
 * scroll no basta, así que cada frase lleva su propio cambio visible (resalte + cursor).
 * `scroll` opcional: desplazamiento lineal hasta un texto, que arranca en `scroll.desde` y llega al 97 % de la voz
 * EN PARALELO a los pasos siguientes (esos deben llevar `mueve: null` para no pelear por el scroll).
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} a
 * @param {string} narracion
 * @param {Paso[]} pasos
 * @param {{ texto: string, desde: string | number }} [scroll]
 */
async function guion(pagina, a, narracion, pasos, scroll) {
  const r = iniciarReloj();
  const instante = (/** @type {string | number} */ en) =>
    typeof en === "number" ? en * a.duracionVoz : Math.max(0, segundoDe(a, narracion, en) - 0.25);
  /** @type {Promise<void> | undefined} */
  let desplazando;
  const lanzarScroll = () => {
    if (scroll && !desplazando) desplazando = recorrerHasta(pagina, r, scroll.texto, a.duracionVoz * 0.97);
  };
  // El cursor viaja en segundo plano: el resalte (lo que sincroniza con la voz) sale puntual y el
  // viaje del cursor no atrasa el paso siguiente. Antes de cada paso se espera al viaje anterior para
  // que dos movimientos nunca se pisen.
  /** @type {Promise<void>} */
  let viaje = Promise.resolve();
  if (scroll && instante(scroll.desde) <= 0) lanzarScroll(); // desde 0: la pantalla se mueve desde el primer segundo
  for (const paso of pasos) {
    if (scroll && !desplazando && instante(scroll.desde) < instante(paso.en)) {
      await a.hastaSegundo(instante(scroll.desde));
      lanzarScroll();
    }
    await a.hastaSegundo(instante(paso.en));
    await viaje;
    if (paso.resalta) await resaltar(pagina, paso.resalta);
    const destino = paso.mueve === undefined ? paso.resalta : paso.mueve;
    if (destino) viaje = a.moverA(destino, 450); // solo mover: nunca pulsa
  }
  await viaje;
  if (scroll) {
    await a.hastaSegundo(instante(scroll.desde));
    lanzarScroll();
    await desplazando;
  }
}

/** Frases ancla (mismas en la escena que termina y en la que arranca): una sola fuente de verdad del empalme. */
const ANCLA = {
  sosAvisar: "Avisar a alguien de confianza",
  atrapadoLlamada: "Si la llamada no entra",
  atrapadoDonde: "¿Dónde estás?",
};

/** Reloj de la escena: el momento en que arrancan las acciones. */
const iniciarReloj = () => ({ t0: Date.now() });

const NARRA_SOS_A =
  "Primero, un botón grande para llamar al 123. Debajo, Puente lo dice sin rodeos: no reemplaza la línea de emergencias, no puede asegurar que alguien te responda y todavía no recibe avisos de peligro desde esta página.";

// Lo que se afirma aquí está escrito en la pantalla (se enmarca): Puente no recibe la ubicación y el
// mensaje lo envía la persona. Se cita lo que dice la página, no una promesa propia.
const NARRA_SOS_B =
  "Más abajo, puedes armar un mensaje con tu ubicación para alguien de confianza. Tu teléfono te pedirá permiso para usar la ubicación, solo para armar ese mensaje. Lo envías tú, por SMS, WhatsApp u otra aplicación. La pantalla dice que Puente no recibe tu ubicación. Y hay dos entradas: una si estás atrapado y otra si ayudas a alguien atrapado cerca.";

const NARRA_ATRAPADO_A =
  "Si estás atrapado o encerrado, primero llama al 123. Esta es la pantalla del modo atrapado: te pide mantener la calma y, si la llamada no entra, probar con un mensaje de texto.";

const NARRA_ATRAPADO_B =
  "Debajo, lo que debes hacer ahora. Ojo: son indicaciones provisionales, tomadas de la Unidad Nacional para la Gestión del Riesgo de Desastres, y todavía no las ha revisado un experto.";

const NARRA_ATRAPADO_C =
  "Después pregunta dónde estás: entre escombros, encerrado, en un vehículo, por el agua o en el lodo. Y por ahora esta página no se guarda en el teléfono para abrirla sin señal.";

// El toque en "No, estoy lejos" ocurre pronto (la pantalla de pregunta es corta y no se puede desplazar):
// así la imagen no se queda quieta esperando.
const NARRA_CERCA =
  "Si no estás ahí, tocas «No, estoy lejos». La pantalla te dice claro: no vayas por tu cuenta. Antes, llama al número de emergencias del lugar donde está la persona, y reúne estos datos: dirección, cuántas personas son y si hay heridos.";

// Narración de la solicitud: la voz va DETRÁS de la pantalla (la acción ocurre antes de que se nombre),
// nunca delante: lo que se afirma en presente ya está a la vista cuando se dice.
const NARRA_SOLICITAR_A =
  "Si no es una emergencia, puedes ensayar aquí el formulario. Paso uno de cinco: país, departamento y municipio.";

const NARRA_SOLICITAR_B =
  "Agua, comida: eliges qué necesitas con un toque. Aquí lo dejamos, antes de enviar.";
/** Rellena el paso 1 sin que se vea (se usa en `preparar` de la escena del paso 2). */
async function rellenarPaso1(pagina, a) {
  await a.irA("/solicitar");
  await pagina.locator("select#pais").selectOption({ label: "Colombia" });
  await pagina.locator("select#departamento").selectOption({ label: "CALDAS" });
  await pagina.locator("select#municipio").selectOption({ index: 1 });
  await a.clicPorTexto("Siguiente", { esperaDespues: 1200 });
}

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c2-pedir-ayuda-sos-atrapado",
  titulo: "Pedir ayuda: SOS, modo atrapado y solicitud",
  // Se declara en el .descripcion.txt: solo lo que ESTE capítulo tapa de verdad.
  oculta: ["enlaces de apoyo y de Sponsors", "los números de emergencia secundarios, salvo el local"],
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Pedir ayuda",
        titulo: "Si estás en peligro, llama al 123",
        pie: "Voz sintética · Datos de ejemplo",
      },
      narracion: "Veamos qué pasa cuando alguien necesita ayuda. Si estás en peligro, llama al 123.",
    },
    {
      tipo: "movil",
      ruta: "/sos",
      titulo: "Pedir ayuda: SOS",
      css: CSS_SIN_OTROS_NUMEROS,
      acciones: (pagina, a) =>
        guion(
          pagina,
          a,
          NARRA_SOS_A,
          [
            { en: 0, resalta: "¿Estás en peligro ahora?" },
            { en: "un botón grande", resalta: "Llamar al", mueve: "Llamar al 123" }, // solo mover: pulsarlo marcaría
            { en: "Debajo, Puente", resalta: "Puente no reemplaza la línea de emergencias" },
            { en: "no puede asegurar", resalta: "Puente no puede asegurar que alguien te responda" },
            { en: "y todavía no recibe", resalta: "Puente todavía no recibe avisos" },
          ],
          // Desde el botón la pantalla baja despacio hasta "Avisar a alguien de confianza" (empalma con la
          // escena siguiente): así ninguna frase deja la imagen quieta. Los pasos siguientes siguen su ritmo.
          { texto: ANCLA.sosAvisar, desde: "un botón grande" },
        ),
      narracion: NARRA_SOS_A,
    },
    {
      tipo: "movil",
      ruta: "/sos",
      titulo: "Pedir ayuda: SOS",
      css: CSS_SIN_OTROS_NUMEROS,
      preparar: async (pagina, a) => {
        await a.irA("/sos");
        await colocarEn(pagina, ANCLA.sosAvisar); // empalma con el final de la escena anterior
      },
      acciones: (pagina, a) =>
        guion(pagina, a, NARRA_SOS_B, [
          // La pantalla baja sin parar desde el primer segundo (el cursor no se mueve: nunca se pulsa nada
          // aquí, ni el permiso de ubicación ni WhatsApp). Solo se enmarca lo que la voz nombra.
          { en: 0, resalta: ANCLA.sosAvisar, mueve: null },
          { en: "Tu teléfono te pedirá", resalta: "Tu teléfono te pedirá permiso", mueve: null },
          { en: "solo para armar", resalta: "Buscar mi ubicación", mueve: null },
          { en: "Lo envías tú", resalta: "Al enviar el mensaje, sale de Puente", mueve: null },
          { en: "por SMS", resalta: "Enviar por mensaje de texto", mueve: null },
          { en: "WhatsApp u otra", resalta: "Enviar por WhatsApp", mueve: null },
          { en: "La pantalla dice", resalta: "Puente no recibe tu ubicación", mueve: null },
          { en: "Y hay dos entradas", resalta: "Estoy atrapado/a o encerrado/a", mueve: null },
          { en: "y otra si ayudas", resalta: "Hay alguien atrapado cerca", mueve: null },
        ], { texto: "Hay alguien atrapado cerca", desde: 0 }),
      narracion: NARRA_SOS_B,
    },
    {
      tipo: "movil",
      ruta: "/sos/atrapado",
      titulo: "Modo atrapado",
      css: CSS_SIN_OTROS_NUMEROS,
      acciones: (pagina, a) =>
        guion(
          pagina,
          a,
          NARRA_ATRAPADO_A,
          [
            { en: 0, resalta: "Mantén la calma. Respira despacio." },
            { en: "primero llama", resalta: "Llamar al", mueve: "Llamar al 123" },
            { en: "te pide mantener", resalta: "Mantén la calma. Respira despacio.", mueve: null },
            { en: "si la llamada no entra", resalta: "Si la llamada no entra", mueve: null },
            { en: "probar con un mensaje", resalta: "Enviar mi ubicación por mensaje", mueve: null },
          ],
          // Baja sin parar toda la escena (empalma con la siguiente, que arranca en "Haz esto ahora").
          { texto: "Haz esto ahora", desde: 0 },
        ),
      narracion: NARRA_ATRAPADO_A,
    },
    {
      tipo: "movil",
      ruta: "/sos/atrapado",
      titulo: "Modo atrapado",
      css: CSS_SIN_OTROS_NUMEROS,
      preparar: async (pagina, a) => {
        await a.irA("/sos/atrapado");
        await colocarEn(pagina, "Haz esto ahora");
      },
      acciones: (pagina, a) =>
        guion(
          pagina,
          a,
          NARRA_ATRAPADO_B,
          [
            { en: 0, resalta: "Haz esto ahora", mueve: null },
            { en: "Debajo", resalta: "Mantén la calma y respira despacio.", mueve: null },
            { en: "hacer ahora", resalta: "Cúbrete boca y nariz con tela.", mueve: null },
            { en: "Ojo:", resalta: "Texto provisional", mueve: null },
            { en: "y todavía no las ha", resalta: "aún sin firma de un experto", mueve: null },
          ],
          // Baja sin parar toda la escena hasta "¿Dónde estás?" (empalma con la siguiente).
          { texto: ANCLA.atrapadoDonde, desde: 0 },
        ),
      narracion: NARRA_ATRAPADO_B,
    },
    {
      tipo: "movil",
      ruta: "/sos/atrapado",
      titulo: "Modo atrapado",
      css: CSS_SIN_OTROS_NUMEROS,
      preparar: async (pagina, a) => {
        await a.irA("/sos/atrapado");
        await colocarEn(pagina, ANCLA.atrapadoDonde);
      },
      // No se toca ninguna opción: hoy "Entre escombros" no despliega instrucciones propias. Solo se
      // enmarca y se señala cada una al ritmo en que la voz las nombra.
      acciones: (pagina, a) =>
        guion(
          pagina,
          a,
          NARRA_ATRAPADO_C,
          [
            { en: 0, resalta: ANCLA.atrapadoDonde },
            { en: "entre escombros", resalta: "Entre escombros", mueve: null },
            { en: "encerrado,", resalta: "Encerrado/a, sin estar atrapado/a", mueve: null },
            { en: "en un vehículo", resalta: "En un vehículo", mueve: null },
            { en: "por el agua", resalta: "Por el agua (inundación)", mueve: null },
            { en: "en el lodo", resalta: "Lodo, tierra o nieve", mueve: null },
            { en: "Y por ahora", resalta: "Esta página todavía no se guarda", mueve: null },
          ],
          // El aviso de "no se guarda" está más abajo: el scroll cubre la cola de la narración.
          { texto: "Esta página todavía no se guarda", desde: 0 },
        ),
      narracion: NARRA_ATRAPADO_C,
    },
    {
      tipo: "movil",
      ruta: "/sos/cerca",
      titulo: "Alguien atrapado cerca",
      css: CSS_SIN_OTROS_NUMEROS,
      acciones: async (pagina, a) => {
        // La pantalla de pregunta es corta y no se desplaza: el clic en "No, estoy lejos" va casi al
        // arrancar (justo antes de decirlo) y de ahí la pantalla baja sin parar hasta "Reúne estos datos".
        const r = iniciarReloj();
        const pregunta = "¿Estás en el lugar donde está la persona?";
        await resaltar(pagina, pregunta);
        // Sin esperar la voz: la pantalla de pregunta no se desplaza y quieta más de 2,5 s se ve colgada.
        await a.clicPorTexto(/^No, estoy lejos/, { esperaDespues: 100 }); // solo muestra instrucciones: no guarda nada
        const llegada = recorrerHasta(pagina, r, "Reúne estos datos", a.duracionVoz * 0.97);
        await resaltar(pagina, "Estoy lejos del lugar");
        await a.hastaSegundo(segundoDe(a, NARRA_CERCA, "no vayas por tu cuenta") - 0.25);
        await resaltar(pagina, "No vayas por tu cuenta");
        await a.hastaSegundo(segundoDe(a, NARRA_CERCA, "y reúne estos datos") - 0.25);
        await resaltar(pagina, "Reúne estos datos");
        await llegada;
      },
      narracion: NARRA_CERCA,
    },
    {
      tipo: "movil",
      ruta: "/solicitar",
      titulo: "Pedir ayuda: solicitud",
      css: CSS_SIN_OTROS_NUMEROS,
      acciones: async (pagina, a) => {
        const r = iniciarReloj();
        // El scroll lento corre TODA la escena en paralelo a los toques: si no, entre un toque y otro
        // la pantalla queda quieta y el video parece colgado. Encima, un resalte salta de bloque en
        // bloque al ritmo de la voz. Cada campo se llena un poco ANTES de que la voz lo nombre.
        const scroll = recorrerHasta(pagina, r, "Siguiente", a.duracionVoz * 0.97);
        const antesDe = (/** @type {string} */ frase, /** @type {number} */ s = 0.25) =>
          a.hastaSegundo(Math.max(0, segundoDe(a, NARRA_SOLICITAR_A, frase) - s));
        await resaltar(pagina, "Elige con toques");
        await antesDe("puedes ensayar");
        await resaltar(pagina, "Aquí nadie va a responder");
        await antesDe("Paso uno");
        await resaltar(pagina, "Paso 1 de 5");
        await antesDe("cinco: país", 0.2);
        await resaltar(pagina, "País");
        await pagina.locator("select#pais").selectOption({ label: "Colombia" });
        await antesDe("departamento y", 0.6);
        await resaltar(pagina, "Departamento");
        await pagina.locator("select#departamento").selectOption({ label: "CALDAS" });
        await antesDe("y municipio", 0.3);
        await resaltar(pagina, "Municipio");
        await pagina.locator("select#municipio").selectOption({ index: 1 }); // primer municipio de la lista
        await scroll;
      },
      narracion: NARRA_SOLICITAR_A,
    },
    {
      tipo: "movil",
      ruta: "/solicitar",
      titulo: "Pedir ayuda: solicitud",
      css: CSS_SIN_OTROS_NUMEROS,
      preparar: rellenarPaso1, // el paso 1 ya se mostró en la escena anterior; aquí se sigue desde el paso 2
      acciones: async (pagina, a) => {
        const r = iniciarReloj();
        const antesDe = (/** @type {string} */ frase, /** @type {number} */ s = 0.25) =>
          a.hastaSegundo(Math.max(0, segundoDe(a, NARRA_SOLICITAR_B, frase) - s));
        // Los toques van PRIMERO y con la página quieta: con scroll en paralelo el botón se mueve entre
        // que se calcula su caja y se pulsa, y se marcaba otra opción. Luego un scroll lento cubre el resto.
        await resaltar(pagina, "Paso 2 de 5");
        await antesDe("Agua, comida", 0);
        await a.clicPorTexto(/^Agua/, { esperaDespues: 200 });
        await antesDe("comida:", 0.3);
        await a.clicPorTexto(/^Comida/, { esperaDespues: 200 });
        const scroll = recorrerHasta(pagina, r, "Siguiente", a.duracionVoz * 0.97);
        await antesDe("Aquí lo dejamos");
        await resaltar(pagina, "Siguiente"); // se señala, no se pulsa: aquí termina el ensayo
        await scroll;
      },
      narracion: NARRA_SOLICITAR_B,
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Lo que todavía no existe",
        titulo: "Nadie atiende alertas de peligro",
        puntos: ["Aún no existe: está diseñado para abrirse solo con personas reales de turno", "Mientras tanto: llama al 123"],
      },
      narracion:
        "Puente todavía no recibe avisos de peligro y nadie atiende alertas. Esa función aún no existe: está diseñada para abrirse solo con personas reales de turno. Mientras tanto, llama al 123.",
    },
  ],
};

export default capitulo;
