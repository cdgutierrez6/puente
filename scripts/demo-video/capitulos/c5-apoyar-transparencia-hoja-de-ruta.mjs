// @ts-check
/**
 * Capítulo 5: Apoyar, transparencia y hoja de ruta (máximo 180 s).
 * Único capítulo donde se menciona el dinero (GitHub Sponsors). Nunca se pulsa el botón de Sponsors.
 *
 * Regla de sincronía: el subtítulo es SIEMPRE la narración completa (no se usa `subtitulo`). Cada escena
 * reparte sus desplazamientos sobre la duración REAL de la voz (`hastaFraccionDeVoz`), así la pantalla
 * siempre se mueve mientras se habla y nunca queda congelada (el generador falla si pasa de 2,5 s).
 *
 * Los textos de /para-empresas, /apoyar, /transparencia y /hoja-de-ruta se leyeron en la instancia local
 * el 2026-12-17 y la hoja de ruta se regrabó el 2026-12-18 contra su versión corregida (src/content/hoja-de-ruta.ts:
 * seguimiento "hecho en el código, la demo no entrega enlace"; mapa "más difícil identificar a alguien";
 * números de emergencia "en curso": el registro por país y /sos ya existen, falta verificar cada número con su fuente oficial;
 * interfaz nueva "en curso", pero la demo en línea ya se sirve con ella). Este capítulo NO oculta nada de ellas.
 * Si otro flujo cambia esos textos, relee la página y ajusta la narración antes de regenerar.
 *
 * PENDIENTE DE PUBLICACIÓN: este capítulo se graba SOLO contra `--base=http://localhost:3921` (la rama feat/apoyo-hitos).
 * /apoyar, /para-empresas y la hoja de ruta actual no existen aún en producción: no publicar este capítulo ni el
 * teaser hasta que esa rama esté desplegada, o el espectador no encontrará lo que se muestra.
 */

/** Duración máxima de un desplazamiento hacia un ancla, para que se lea como lectura y no como salto (ms). */
const SUAVE = 1700;
/** Velocidad de la deriva entre anclas (px/s): lo bastante lenta para leer, lo bastante rápida para que el cuadro nunca quede quieto. */
const DERIVA_PX_S = 34;

/**
 * Desplazamiento LINEAL (sin aceleración) durante `ms`: la pantalla de app nunca debe quedar quieta más de ~2 s
 * mientras la voz sigue (el QA mide con freezedetect). Sube si abajo no queda página para recorrer.
 * @param {import("playwright").Page} pagina @param {number} ms
 */
async function derivar(pagina, ms) {
  if (ms < 200) return;
  await pagina.evaluate(
    ({ ms, vel }) =>
      new Promise((fin) => {
        const y0 = window.scrollY;
        const resto = document.documentElement.scrollHeight - window.innerHeight - y0;
        const dist = (vel * ms) / 1000;
        const dy = resto >= dist ? dist : -Math.min(dist, y0);
        const t0 = performance.now();
        const paso = (/** @type {number} */ t) => {
          const p = Math.min(1, (t - t0) / ms);
          window.scrollTo({ top: y0 + dy * p, behavior: "instant" });
          if (p < 1) requestAnimationFrame(paso);
          else fin(undefined);
        };
        requestAnimationFrame(paso);
      }),
    { ms, vel: DERIVA_PX_S },
  );
}

/**
 * Reparte el movimiento sobre TODA la voz: en cada ancla centra el texto (hasta SUAVE ms) y, hasta la
 * siguiente ancla (o el final de la voz), sigue con una deriva lineal. Así la pantalla se mueve siempre
 * mientras se habla. Mantener las anclas en el orden en que aparecen en la página.
 * @param {import("../lib/ayudas.mjs").Ayudas} a
 * @param {import("playwright").Page} pagina
 * @param {ReadonlyArray<readonly [number, string | RegExp]>} pasos [fracción de la voz, texto a centrar]
 */
async function recorrer(a, pagina, pasos) {
  const fin = a.duracionVoz + 0.3;
  const vp = pagina.viewportSize() ?? { width: 1280, height: 720 };
  const t0 = Date.now();
  const transcurrido = () => (Date.now() - t0) / 1000;
  for (let i = 0; i < pasos.length; i++) {
    const [fraccion, texto] = pasos[i];
    await a.hastaFraccionDeVoz(fraccion);
    const siguiente = i + 1 < pasos.length ? pasos[i + 1][0] * a.duracionVoz : fin;
    const hueco = Math.max(0.6, siguiente - fraccion * a.duracionVoz);
    const nombre = typeof texto === "string" ? new RegExp(texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : texto;
    const caja = await pagina.getByText(nombre).first().boundingBox();
    if (caja) await a.scrollSuave(caja.y + caja.height / 2 - vp.height * 0.45, Math.min(SUAVE, hueco * 600));
    await derivar(pagina, (siguiente - transcurrido()) * 1000);
  }
  await a.hastaSegundo(fin);
}

/**
 * Escena móvil: abre `ruta` y reparte los desplazamientos sobre la voz.
 * @param {string} ruta @param {string} narracion @param {ReadonlyArray<readonly [number, string | RegExp]>} pasos
 */
const movil = (ruta, narracion, pasos) => ({
  tipo: /** @type {const} */ ("movil"),
  ruta,
  acciones: async (/** @type {import("playwright").Page} */ pagina, /** @type {import("../lib/ayudas.mjs").Ayudas} */ a) => recorrer(a, pagina, pasos),
  narracion,
});

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c5-apoyar-transparencia-hoja-de-ruta",
  titulo: "Apoyar, transparencia y hoja de ruta",
  // Nada que declarar: este capítulo no tapa ni edita ningún texto de las páginas (la hoja de ruta ya viene corregida).
  escenas: [
    // Acotado a ~2 min para LinkedIn: una escena por idea, anclas en el orden de la página.
    movil(
      "/para-empresas",
      "Si es una emergencia, llama primero al 123. Si eres una empresa u organización, puedes evaluar Puente hoy, sin permiso y sin datos reales. No hay clientes ni casos de éxito todavía. Hay una ruta de una hora, cuyas guías nadie ha verificado de punta a punta.",
      [
        [0.05, "Qué es y qué no es"],
        [0.3, "No tenemos clientes"],
        [0.5, "Evalúa Puente en 1 hora"],
        [0.7, "Revisa seguridad y privacidad"],
        [0.88, /Guía escrita, sin verificar de punta a punta/],
      ],
    ),
    movil(
      "/apoyar",
      "Puente es software libre que mantiene una sola persona. Apoyarlo no es donar a damnificados: ese dinero no llega a las personas afectadas. Serviría para servidores, revisión de seguridad externa y asesoría legal. Son destinos previstos, no gastos hechos.",
      [
        [0.0, "Puente es software libre"],
        [0.2, "Apoyar el software no es donar a damnificados"],
        [0.5, "En qué se usaría el dinero"],
        [0.7, "Una revisión de seguridad hecha por alguien ajeno"],
        [0.86, "Asesoría de un abogado"],
      ],
    ),
    movil(
      "/apoyar",
      // Solo se muestran los montos y la plataforma externa: NO se mueve el cursor al botón ni se pulsa.
      "Se apoya por GitHub Sponsors, una plataforma externa donde Puente no guarda datos de pago. Hay montos de tres, diez y veinticinco dólares. Los costos son estimados y no hay una meta publicada.",
      [
        [0.0, /^Cómo apoyar$/],
        [0.4, "Organizaciones y empresas: el nivel"],
        [0.7, "Todavía no publicamos una meta"],
      ],
    ),
    movil(
      "/apoyar",
      "Tu dinero no da acceso a casos ni a datos, no cambia a quién se atiende primero y no es una inversión. El libro de fondos, público, aún no tiene movimientos.",
      [
        [0.0, "Lo que tu dinero no hace"],
        [0.4, "No es una inversión"],
        [0.75, "Aún sin movimientos"],
      ],
    ),
    movil(
      "/transparencia",
      "¿Cuántas personas reales han pedido ayuda? Ninguna. ¿Cuánto tarda la primera respuesta? No se ha medido, y no hay plazo comprometido. Lo único medido son pruebas del código, no de personas.",
      [
        [0.12, "Casos de personas reales"],
        [0.4, "Tiempo hasta la primera respuesta"],
        [0.7, "Pruebas automáticas del código"],
      ],
    ),
    movil(
      "/hoja-de-ruta",
      "La hoja de ruta marca cada punto como hecho en la demo, en curso o no existe todavía. Aquí solo la leemos. Hecho no quiere decir probado con personas reales, y no hay fechas de entrega.",
      [
        [0.15, /quiere decir que está en el código/],
        [0.75, "No ponemos fechas de entrega"],
      ],
    ),
    movil(
      "/hoja-de-ruta",
      "Según la hoja, pedir ayuda desde el celular está hecho. El enlace personal de seguimiento también, en el código, pero la demostración no guarda solicitudes ni lo entrega. En curso: verificar cada número de emergencia con su fuente oficial; el registro por país ya existe. Avisar a Puente no existe: nadie atiende alertas.",
      [
        [0.0, "Pedir ayuda desde el celular"],
        [0.2, "Seguir el caso con un enlace personal"],
        [0.55, "Número local de emergencia primero"],
        [0.88, "Avisar a Puente desde el SOS"],
      ],
    ),
    movil(
      "/hoja-de-ruta",
      "También está hecho en la demo el mapa por zonas y el panel para organizaciones, con datos de ejemplo. No existe todavía: WhatsApp, organizaciones aliadas, datos de personas reales ni un simulacro con personas de turno.",
      [
        [0.0, "Mapa público por zona"],
        [0.2, "Panel para organizaciones: tomar casos"],
        [0.45, "Organizaciones y coordinadores aliados"],
        [0.65, "Mensajes por WhatsApp"],
        [0.85, "Simulacro con personas de turno"],
      ],
    ),
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Lo que consta en el repositorio",
        titulo: "Revisa el código tú mismo",
        // Solo lo que se comprueba leyendo el repositorio: en esta escena no se ve nada funcionando, así que no se afirma
        // nada más en presente (invariante: lo afirmado en presente se ve en pantalla).
        puntos: ["Licencia AGPL-3.0, con protección contra clones cerrados", "Pruebas automáticas del código, no de personas reales"],
        pie: "Pruebas del código, no de personas reales",
      },
      // Coma antes de AGPL: tras una palabra en -a la voz funde la "A" y se oye "GPL" (ver teaser.mjs).
      narracion:
        "Lo que consta en el repositorio: código abierto con licencia, AGPL, que protege contra clones cerrados, y pruebas del código, no de personas.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Según la hoja de ruta",
        titulo: "En el código y con pruebas, no con personas reales",
        puntos: ["Mapa: solo zonas con 5 solicitudes o más", "Contacto: lo ve solo quien toma el caso, con registro"],
        pie: "Descrito en la hoja de ruta; no se muestra funcionando en este video",
      },
      narracion: "Según la hoja, hecho en el código con pruebas: el mapa muestra zonas desde cinco solicitudes, y el contacto lo ve solo quien toma el caso.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Puente",
        titulo: "Pruébalo, revísalo o apóyalo",
        puntos: ["Demostración: puente-ayuda.vercel.app", "Código: github.com/cdgutierrez6/puente"],
        pie: "Voz sintética · Datos de ejemplo · Demostración técnica en camino a un piloto",
      },
      narracion:
        "Puente es una demostración técnica, en camino a un piloto. Puedes probarla, revisarla o apoyarla. Esta presentación usó una voz sintética.",
    },
  ],
};

export default capitulo;
