// @ts-check
/**
 * Teaser para LinkedIn (60 a 80 s). Resume: aviso de demo, SOS (123 primero), mapa con k-anonimato,
 * hoja de ruta honesta, ruta para empresas y licencia abierta.
 * Reglas: sin dinero (se ocultan los enlaces a Sponsors y /apoyar); solo el 123 a la vista;
 * nada se envía en producción. Textos verificados en producción el 2026-12-17.
 * Las dos diapositivas "Lo que NO existe" salen de los ítems con estado "no-existe" de src/content/hoja-de-ruta.ts
 * (aviso a Puente, aliados reales, datos reales, IA con datos reales, WhatsApp, simulacro de campo). Si esa lista cambia, revísala.
 * Narración auditada: toda frase en presente sobre una capacidad se ve funcionando en la pantalla de su escena;
 * lo que es diseño dice "está pensado para" o "todavía no existe".
 */

/** Oculta 119/132/144 (solo queda el 123), todo enlace a Sponsors o a la página de apoyo, y el cursor falso. */
const CSS_LIMPIO = `
a[href^="tel:119"], a[href^="tel:132"], a[href^="tel:144"],
li:has(> a[href^="tel:119"]), li:has(> a[href^="tel:132"]), li:has(> a[href^="tel:144"]),
a[href*="sponsors"], a[href*="/apoyar"] { display: none !important; }
html > div[aria-hidden="true"][style*="2147483647"] { display: none !important; }
`;

/**
 * Mantiene la pantalla en movimiento hasta que termina la voz: el generador rechaza una pantalla de app
 * congelada más de 2,5 s, y una narración de 12 s sobre una página quieta lo es. Baja y sube por tramos de
 * ~2 s; el "porqué" del vaivén es que la página es más corta que la narración.
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} a
 * @param {number} [margenFinal] segundos antes del final de la voz en que se deja de mover
 */
async function recorrerHastaFinDeVoz(pagina, a, margenFinal = 0.3) {
  let bajando = true;
  while (a.duracionVoz > 0) {
    const restante = a.duracionVoz - margenFinal - (Date.now() - inicioEscena.get(a)) / 1000;
    if (restante < 0.9) break;
    const { y, max } = await pagina.evaluate(() => ({ y: window.scrollY, max: document.documentElement.scrollHeight - window.innerHeight }));
    if (bajando && y >= max - 4) bajando = false;
    if (!bajando && y <= 4) bajando = true;
    await a.scrollSuave(bajando ? 220 : -220, Math.min(2000, restante * 1000 - 200));
    await a.esperar(250);
  }
}
/** Instante en que arrancaron las acciones de cada escena (clave: sus ayudas). */
const inicioEscena = new WeakMap();

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "teaser",
  titulo: "Teaser para LinkedIn",
  // Se declara en el .descripcion.txt: solo lo que ESTE capítulo tapa de verdad.
  oculta: ["enlaces de apoyo y de Sponsors", "los números de emergencia secundarios, salvo el local"],
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Voz sintética · Datos de ejemplo",
        titulo: "Una herramienta pensada para coordinar ayuda en un desastre.",
        puntos: ["Todavía NO es un servicio de emergencias."],
        pie: "Demostración técnica con datos de ejemplo",
      },
      narracion:
        "Esto es Puente, una herramienta pensada para coordinar la ayuda después de un desastre. Hoy es una demostración técnica con datos de ejemplo, y la voz que escuchas es sintética.",
    },
    {
      tipo: "movil",
      titulo: "Si estás en peligro",
      ruta: "/sos",
      css: CSS_LIMPIO,
      acciones: async (pagina, ayudas) => {
        inicioEscena.set(ayudas, Date.now());
        await pagina.evaluate(() => window.scrollTo(0, 0));
        await ayudas.esperar(1300); // '¿Estás en peligro ahora?' y 'Llamar al 123'
        await ayudas.scrollSuave(90, 900);
        await ayudas.esperar(700);
        await ayudas.scrollSuaveA("Puente no reemplaza la línea de emergencias", 2200);
        await ayudas.esperar(1000);
        await recorrerHastaFinDeVoz(pagina, ayudas);
      },
      narracion:
        "Si estás en peligro, lo primero es llamar al 123: en esta pantalla la llamada va primero. Puente no reemplaza a las líneas de emergencia, y la propia página lo dice.",
    },
    {
      tipo: "movil",
      titulo: "El mapa",
      ruta: "/mapa",
      css: CSS_LIMPIO,
      acciones: async (pagina, ayudas) => {
        inicioEscena.set(ayudas, Date.now());
        await pagina.waitForTimeout(2200); // el mapa pinta sus marcadores
        await ayudas.scrollSuave(260, 2200);
        await ayudas.esperar(600);
        await ayudas.scrollSuaveA("al menos 5 solicitudes", 2200);
        await ayudas.esperar(1200);
        await recorrerHastaFinDeVoz(pagina, ayudas);
      },
      narracion:
        "El mapa muestra necesidades por zonas, nunca por personas. Una zona solo aparece si reúne al menos cinco solicitudes, para que sea más difícil identificar a alguien. Los casos son de ejemplo.",
    },
    {
      tipo: "movil",
      titulo: "Recorrido de demostración",
      ruta: "/demo",
      css: CSS_LIMPIO,
      acciones: async (pagina, ayudas) => {
        inicioEscena.set(ayudas, Date.now());
        await ayudas.esperar(2200); // 'Todo lo que verás usa casos ficticios'
        await ayudas.scrollSuave(420, 2400);
        await ayudas.esperar(800);
        await recorrerHastaFinDeVoz(pagina, ayudas);
      },
      narracion:
        "Hay un recorrido de demostración con casos ficticios marcados como ejemplo, para probarlo sin escribir datos reales.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Sin adornos",
        titulo: "Lo que NO existe todavía",
        puntos: [
          "Aviso a Puente desde el SOS: nadie atiende alertas",
          "Organizaciones y coordinadores aliados, ni convenios",
          "Recibir datos de personas reales",
        ],
        pie: "Fuente: Hoja de ruta pública del proyecto",
      },
      narracion:
        "Y decimos lo que todavía no existe. Nadie atiende alertas, así que no hay aviso a Puente. Tampoco hay organizaciones aliadas ni convenios, y Puente no recibe datos de personas reales.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Sin adornos",
        titulo: "Lo que NO existe todavía",
        puntos: [
          "Inteligencia artificial con casos reales: está apagada",
          "Mensajes por WhatsApp",
          "Simulacro de campo: sin tiempos de respuesta medidos",
          "Fechas de entrega: no inventamos ninguna",
        ],
        pie: "Fuente: Hoja de ruta pública del proyecto",
      },
      narracion:
        "Tampoco hay inteligencia artificial con casos reales, ni mensajes por WhatsApp, ni un simulacro de campo que mida tiempos de respuesta. Por eso no prometemos tiempos ni fechas.",
    },
    {
      tipo: "movil",
      titulo: "Para organizaciones y empresas",
      ruta: "/para-empresas",
      css: CSS_LIMPIO,
      acciones: async (pagina, ayudas) => {
        inicioEscena.set(ayudas, Date.now());
        await ayudas.esperar(1800);
        await ayudas.scrollSuave(380, 2200);
        await ayudas.esperar(600);
        await ayudas.scrollSuaveA("Paso 2", 2200);
        await ayudas.esperar(1200);
        await recorrerHastaFinDeVoz(pagina, ayudas);
      },
      narracion:
        "Si tienes una organización o una empresa, esta página propone una ruta de una hora para evaluarlo, sin datos reales, que todavía nadie ha verificado de punta a punta.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Código abierto · AGPL-3.0",
        titulo: "Pruébalo, revísalo o dinos qué falla",
        puntos: ["Demo: puente-ayuda.vercel.app", "Código: github.com/cdgutierrez6/puente"],
        pie: "Demostración técnica en camino a un piloto",
      },
      // "AGPL" va escrito y precedido de una pausa (coma): tras una palabra en -a la voz funde la "A" ("licencia A G P L" se oye "GPL").
      // "AGPL" va escrito: lib/siglas.mjs lo deletrea para la voz ("A G P L") y el subtítulo conserva el texto.
      narracion:
        "Puente es código abierto. Su licencia, AGPL, protege contra copias cerradas. Si quieres probarlo, revisarlo o decirnos qué falla, los enlaces están en pantalla.",
    },
  ],
};

export default capitulo;
