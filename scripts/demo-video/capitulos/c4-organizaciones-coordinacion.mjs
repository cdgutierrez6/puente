// @ts-check
/**
 * Capítulo 4: el panel de organizaciones. El panel exige sesión, así que se graba SOLO en una copia
 * LOCAL de la demo (puerto 3921, base `puente_video`, datos de siembra [Ejemplo]); nunca en producción.
 * Requisitos previos: servidor local en :3921 con PUENTE_MODO=demo y el seed demo aplicado.
 * Cada escena abre su propio contexto, por eso `preparar` inicia sesión sin que salga en el video.
 * El video se entiende suelto (no depende de los otros capítulos) y los subtítulos salen SIEMPRE de la
 * narración: aquí no hay campo `subtitulo`, para que lo escrito y lo dicho no se separen.
 * Pacing: la voz manda; cada escena graba más o menos lo que dura su narración (hay un aviso al generar si no).
 */
import { idRelayAbierto, OCULTAR_CORREOS, restablecerCasosTomados } from "../lib/panel-local.mjs";
import { ejecutar } from "../lib/proc.mjs";
import { esBaseLocal } from "../lib/config.mjs";

/**
 * Libera el cupo de login de la copia LOCAL de video. El login real limita a 10 intentos por correo cada 5 min;
 * este capítulo entra una vez por escena (más el calentamiento) y, con otras grabaciones o revisiones en paralelo,
 * el cupo se agotaba: el botón respondía "No se pudo entrar" a plena vista. Solo toca la base `puente_video`
 * (mismos nombres de infraestructura que panel-local.mjs, que no los exporta).
 * @returns {Promise<void>}
 */
const liberarCupoDeLogin = () =>
  ejecutar("docker", ["exec", "puente-db", "psql", "-U", "puente", "-d", "puente_video", "-v", "ON_ERROR_STOP=1", "-c", "delete from rate_limit where clave like 'login:%'"]).then(() => undefined);

/**
 * Espera a que "Entrar como coordinador de ejemplo" termine de crear la sesión y deja la página en /panel.
 * El porqué: el navegador que graba va corto de CPU (video activo a doble resolución) y a veces tarda decenas de
 * segundos, o nunca, en seguir la redirección del servidor; mientras tanto el botón muestra un "No se pudo entrar"
 * falso (la sesión SÍ se crea) y la página queda en blanco. Se espera la respuesta 200 del servidor y, si el
 * navegador no avanza solo en 0,7 s, se abre el mismo destino con la sesión que el botón ya creó.
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} ayudas
 * @param {() => Promise<void>} pulsar acción que pulsa el botón (fuera o dentro de cámara)
 */
async function esperarSesionYPanel(pagina, ayudas, pulsar) {
  if (!esBaseLocal(ayudas.base)) throw new Error(`Solo corre contra una instancia local (3921-3929), no ${ayudas.base}`);
  const sesionCreada = pagina.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/ingresar" && r.status() === 200, { timeout: 90000 });
  await pulsar();
  await sesionCreada;
  await pagina.waitForURL(/\/panel/, { timeout: 700 }).catch(() => pagina.goto(`${ayudas.base}/panel`, { waitUntil: "load", timeout: 60000 }));
  await pagina.waitForURL(/\/panel/, { timeout: 30000 });
}

/**
 * Entra fuera de cámara con el botón de ejemplo (no escribe nada).
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} ayudas
 */
async function entrarFueraDeCamara(pagina, ayudas) {
  // El servidor puede rechazar un intento suelto (p. ej. el limitador de login falla cerrado bajo carga): se reintenta
  // con el cupo liberado en vez de tumbar toda la grabación.
  for (let intento = 1; ; intento++) {
    try {
      await liberarCupoDeLogin();
      await ayudas.irA("/ingresar");
      await esperarSesionYPanel(pagina, ayudas, () => pagina.getByRole("button", { name: /coordinador de ejemplo/i }).click());
      break;
    } catch (e) {
      if (intento >= 3) throw e;
      await pagina.context().clearCookies();
    }
  }
  await pagina.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => undefined);
}

/**
 * Inicia sesión fuera de cámara y deja la página en `ruta`.
 * @param {string} ruta
 * @returns {NonNullable<import("../lib/capitulo.mjs").Escena["preparar"]>}
 */
const sesionEn = (ruta) => async (pagina, ayudas) => {
  await liberarCupoDeLogin();
  await entrarFueraDeCamara(pagina, ayudas);
  if (!pagina.url().endsWith(ruta)) await ayudas.irA(ruta);
  await ayudas.esperar(500);
};

/**
 * Ejecuta `f` y, si la página navegó justo en ese instante ("Execution context was destroyed"), espera a que asiente
 * y lo reintenta. El porqué: con el servidor lento, Aplicar filtros navega más tarde de lo esperado y una lectura
 * suelta tumbaba la grabación entera.
 * @template T
 * @param {import("playwright").Page} pagina
 * @param {() => Promise<T>} f
 * @returns {Promise<T>}
 */
async function sinNavegando(pagina, f) {
  for (let intento = 0; ; intento++) {
    try {
      return await f();
    } catch (e) {
      if (intento >= 6 || !/Execution context was destroyed|navigation/i.test(String(e))) throw e;
      await pagina.waitForLoadState("load", { timeout: 15000 }).catch(() => undefined);
      await pagina.waitForTimeout(500);
    }
  }
}

/** Contorno visible sobre la primera tarjeta de caso de ejemplo (solo para enfocar la mirada). */
const resaltarPrimeraTarjeta = (/** @type {import("playwright").Page} */ pagina) =>
  sinNavegando(pagina, () => pagina.evaluate(() => {
    const t = [...document.querySelectorAll("li, article")].find((e) => /\[Ejemplo\]/.test(e.textContent ?? "") && /Tomar caso/.test(e.textContent ?? ""));
    if (t instanceof HTMLElement) {
      t.style.outline = "4px solid #2dd4bf";
      t.style.outlineOffset = "4px";
      t.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }));


/**
 * Mantiene la pantalla EN MOVIMIENTO durante `ms`: scroll suave de ida y vuelta (la página nunca queda quieta
 * más de ~1,5 s) y, si la página no tiene recorrido, el cursor recorre la zona. El porqué: un video donde la app
 * se queda congelada varios segundos parece colgado, aunque la voz siga hablando.
 * @param {import("playwright").Page} pagina
 * @param {import("../lib/ayudas.mjs").Ayudas} ayudas
 * @param {number} ms
 */
async function pasear(pagina, ayudas, ms) {
  const fin = Date.now() + ms;
  const { max } = await sinNavegando(pagina, () => pagina.evaluate(() => ({ max: document.documentElement.scrollHeight - window.innerHeight })));
  if (max < 400) {
    // Poco recorrido: acercamiento suave de ida y vuelta (solo en el <body>: el cursor falso cuelga de <html> y no se deforma)
    // y el cursor recorre la zona en zigzag, para que la pantalla no quede quieta ni 2 s.
    await pagina.evaluate((dur) => {
      document.body.style.transformOrigin = "50% 25%";
      document.body.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }], { duration: dur, direction: "alternate", iterations: Infinity, easing: "ease-in-out" });
    }, 1800);
    const puntos = [[360, 300], [980, 420], [520, 560], [1100, 280]];
    for (let i = 0; Date.now() < fin; i++) {
      const [x, y] = puntos[i % puntos.length];
      await pagina.mouse.move(x, y, { steps: 40 });
      await ayudas.esperar(Math.min(250, Math.max(0, fin - Date.now())));
    }
    await pagina.evaluate(() => document.body.getAnimations().forEach((a) => a.cancel()));
    return;
  }
  let dir = 1;
  while (Date.now() < fin) {
    const { y } = await sinNavegando(pagina, () => pagina.evaluate(() => ({ y: window.scrollY })));
    const resto = fin - Date.now();
    if (y + dir * 240 > max) dir = -1;
    if (y + dir * 240 < 0) dir = 1;
    // El cursor se desliza un poco en cada vuelta: si el scroll se atasca por carga del equipo, la pantalla sigue viva.
    await pagina.mouse.move(500 + (Date.now() % 600), 300 + (Date.now() % 200), { steps: 6 }).catch(() => undefined);
    await sinNavegando(pagina, () => ayudas.scrollSuave(dir * 240, Math.min(1400, Math.max(400, resto))));
    await ayudas.esperar(Math.min(150, Math.max(0, fin - Date.now())));
  }
}

/**
 * Acercamiento suave de ida y vuelta SOLO en el <body> (el cursor falso cuelga de <html> y no se deforma). El porqué:
 * mientras el cursor recorre un formulario, el cursor solo mueve muy pocos píxeles y la pantalla se lee como quieta.
 * Detenerlo (`detenerAcercamiento`) antes de pulsar: con la página escalada el botón se desplaza y el clic podría fallar.
 * @param {import("playwright").Page} pagina
 */
const acercar = (pagina) => pagina.evaluate(() => {
  document.body.style.transformOrigin = "50% 25%";
  document.body.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }], { duration: 2000, direction: "alternate", iterations: Infinity, easing: "ease-in-out" });
});
const detenerAcercamiento = (/** @type {import("playwright").Page} */ pagina) => pagina.evaluate(() => document.body.getAnimations().forEach((a) => a.cancel()));

/** Última posición del cursor falso por página (para deslizar desde donde quedó, sin saltos). */
const posCursor = new WeakMap();

/**
 * Desliza el cursor hasta el centro de `destino` en `ms` DE RELOJ, pase lo que pase. El porqué: `ayudas.moverA`
 * da un número fijo de pasos y cada paso es una llamada al navegador; con la máquina cargada cada paso tarda 5x
 * y un gesto de 1,4 s duraba 6 s, desfasando la imagen de la voz (la escena de entrada llegó a 26 s para 7 s de voz).
 * Aquí el avance se calcula con el tiempo transcurrido: con carga el cursor va a saltos, pero llega a tiempo.
 * @param {import("playwright").Page} pagina
 * @param {import("playwright").Locator} destino
 * @param {number} ms
 */
async function deslizarA(pagina, destino, ms) {
  await destino.waitFor({ state: "visible", timeout: 15000 });
  const caja = await destino.boundingBox();
  if (!caja) throw new Error("elemento sin caja visible");
  const vp = pagina.viewportSize() ?? { width: 1280, height: 720 };
  const a = posCursor.get(pagina) ?? { x: vp.width * 0.5, y: vp.height * 0.75 };
  const b = { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
  const t0 = Date.now();
  for (;;) {
    const p = Math.min(1, (Date.now() - t0) / ms);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    await pagina.mouse.move(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e);
    if (p >= 1) break;
  }
  posCursor.set(pagina, b);
}

/** Pulsa donde está el cursor (mismo gesto que `ayudas.clicPorTexto`, sin su recorrido de pasos fijos). */
async function pulsar(/** @type {import("playwright").Page} */ pagina) {
  await pagina.mouse.down();
  await pagina.waitForTimeout(90);
  await pagina.mouse.up();
}

/** @type {import("../lib/capitulo.mjs").Capitulo} */
const capitulo = {
  id: "c4-organizaciones-coordinacion",
  titulo: "Organizaciones y coordinación: el panel",
  // Se declara en el .descripcion.txt: solo lo que ESTE capítulo tapa de verdad.
  oculta: ["los correos de ejemplo del panel, enmascarados", "el indicador del servidor de desarrollo", "un aviso falso de conexión del botón de entrada, causado por el navegador de grabación (la sesión sí se crea)", "la espera del inicio de sesión: el video corta justo después de pulsar el botón y la escena siguiente ya muestra el panel con la sesión abierta (en la grabación real, entrar tarda unos segundos)"],
  base: "http://localhost:3921",
  // Reproducible: sin casos "tomados" en grabaciones anteriores, el primero de la lista siempre sale libre.
  antes: async () => {
    await liberarCupoDeLogin();
    await restablecerCasosTomados();
  },
  escenas: [
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Panel de organizaciones",
        titulo: "Lo que ve una organización",
        pie: "Riesgo para la vida ahora: llama al 123. Demostración técnica con datos de ejemplo",
      },
      narracion:
        "Si hay riesgo para la vida ahora, llama al 123: Puente no reemplaza la línea de emergencias. Esto es una demostración técnica de Puente, para coordinar ayuda en desastres. Aquí: lo que ve una organización.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Cómo se grabó",
        titulo: "Copia local, datos de ejemplo",
        pie: "Cuenta de ejemplo, sin datos de nadie",
      },
      narracion:
        "Está grabado en una copia local de la demostración, con datos de ejemplo, porque el panel pide entrar con una cuenta. La voz es sintética.",
    },
    {
      tipo: "escritorio",
      ruta: "/ingresar",
      scriptInicial: OCULTAR_CORREOS,
      // Con el video activo el botón muestra un "No se pudo entrar" falso aunque la sesión sí se crea (ver esperarSesionYPanel):
      // solo en esta escena se oculta ese aviso, y queda declarado en `oculta`.
      css: "[role=alert] { display: none !important; }",
      // Calentamiento fuera de cámara: el servidor de desarrollo compila la acción de entrada y /panel la primera vez,
      // y en cámara eso se veía como "No se pudo entrar" y una pantalla en blanco. Se entra una vez, se borra la sesión
      // y se vuelve al login limpio; la toma real pulsa el botón con todo ya compilado.
      preparar: async (pagina, ayudas) => {
        await liberarCupoDeLogin();
        await entrarFueraDeCamara(pagina, ayudas);
        await pagina.context().clearCookies();
        await liberarCupoDeLogin(); // el calentamiento gastó un intento: la toma real parte con cupo completo
        await ayudas.irA("/ingresar");
      },
      acciones: async (pagina, ayudas) => {
        // Escena corta a propósito y SIN esperar el inicio de sesión en cámara: con el servidor de desarrollo cargado
        // esa espera duraba decenas de segundos con el botón en "Entrando…" (pantalla muerta). La petición de entrada se
        // retiene (nunca llega al servidor) y la escena termina justo tras el clic; el panel se ve en la escena
        // siguiente, que entra fuera de cámara. Lo que se ve es verdad: un botón de ejemplo que se pulsa, sin escribir nada.
        await pagina.route("**/ingresar", (ruta) => (ruta.request().method() === "POST" ? undefined : ruta.continue()));
        // El formulario casi no tiene recorrido: un acercamiento suave de ida y vuelta (solo en el <body>: el cursor falso
        // cuelga de <html>) y el cursor recorriéndolo mantienen la pantalla viva mientras la voz habla.
        await acercar(pagina);
        const titulo = pagina.getByText("Panel de coordinación de Puente").first();
        const boton = pagina.getByRole("button", { name: /coordinador de ejemplo/i });
        await deslizarA(pagina, titulo, 1100);
        await deslizarA(pagina, boton, 1100);
        await ayudas.hastaFraccionDeVoz(0.76);
        await detenerAcercamiento(pagina);
        await deslizarA(pagina, boton, 500);
        await pulsar(pagina);
        // Tras el clic el botón queda en "Entrando…" (la petición se retiene a propósito): se mantiene la pantalla viva
        // con el acercamiento y el cursor hasta que termina la voz, sin inventar contenido.
        await acercar(pagina);
        const fin = Date.now() + 1400;
        const zig = [[420, 380], [900, 460], [600, 560], [1050, 340]];
        for (let i = 0; Date.now() < fin; i++) {
          const [x, y] = zig[i % zig.length];
          await pagina.mouse.move(x, y, { steps: 25 }).catch(() => undefined);
        }
      },
      narracion:
        "Se entra con una cuenta ficticia, sin datos de nadie: es un botón de la demostración y no hay que escribir nada.",
    },
    {
      // Escena propia para que la voz diga "decenas de casos" con el panel ya en pantalla (antes lo decía durante el login).
      tipo: "escritorio",
      ruta: "/panel",
      scriptInicial: OCULTAR_CORREOS,
      preparar: sesionEn("/panel"),
      acciones: async (pagina, ayudas) => {
        await pasear(pagina, ayudas, 12500);
      },
      narracion:
        "Entrar tarda unos segundos: el video corta esa espera. El panel muestra decenas de casos de ejemplo, ordenados por prioridad: primero los críticos. Ninguno es una persona real.",
    },
    {
      tipo: "escritorio",
      ruta: "/panel",
      scriptInicial: OCULTAR_CORREOS,
      // Calentamiento fuera de cámara de la consulta filtrada (misma URL que produce "Aplicar filtros"): con el servidor
      // cargado la primera vez tardaba ~8 s con la pantalla a medias, y en cámara eso es tiempo muerto.
      preparar: async (pagina, ayudas) => {
        await sesionEn("/panel")(pagina, ayudas);
        await pagina.request.get(`${ayudas.base}/panel?prioridad=CRITICO`, { timeout: 60000 }).catch(() => undefined);
      },
      acciones: async (pagina, ayudas) => {
        await pasear(pagina, ayudas, 1200);
        await acercar(pagina);
        await ayudas.moverA("Prioridad", 700);
        await ayudas.moverA("Municipio", 700);
        await ayudas.moverA("Estado de la necesidad", 700);
        await pagina.getByLabel("Prioridad").selectOption({ label: "Crítico" });
        await ayudas.esperar(400);
        await detenerAcercamiento(pagina);
        await deslizarA(pagina, pagina.getByRole("button", { name: /Aplicar filtros/i }), 600);
        await pulsar(pagina);
        // Aplicar filtros navega (query string) y el servidor puede tardar: mientras la URL cambia la pantalla se mantiene
        // en movimiento (acercamiento suave + cursor en zigzag) para que no se lea como colgada.
        await acercar(pagina).catch(() => undefined);
        const puntosEspera = [[420, 380], [900, 460], [600, 560], [1050, 340]];
        let url = pagina.waitForURL(/prioridad=/i, { timeout: 15000 }).then(() => true, () => true);
        let listo = false;
        url.then(() => { listo = true; });
        for (let i = 0; !listo && i < 40; i++) {
          const [x, y] = puntosEspera[i % puntosEspera.length];
          await pagina.mouse.move(x, y, { steps: 12 }).catch(() => undefined);
        }
        await pagina.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => undefined);
        await ayudas.esperar(700);
        await resaltarPrimeraTarjeta(pagina);
        await pasear(pagina, ayudas, 2500);
      },
      narracion:
        "Se puede filtrar por prioridad, por municipio y por estado de la necesidad. Aquí elegimos solo los casos críticos. Cada tarjeta dice qué necesita la persona, en qué municipio está y qué tan urgente es, y todas llevan la etiqueta Ejemplo, porque ninguna es real.",
    },
    {
      tipo: "escritorio",
      ruta: "/panel",
      scriptInicial: OCULTAR_CORREOS,
      // Calentamiento fuera de cámara de la acción de tomar caso: la primera vez el servidor la compila y en cámara el botón
      // quedaba ~3 s en "Enviando" con la imagen quieta. Se toma un caso, se espera el "Tuyo", se restablece la base y se
      // recarga: la toma real parte de un panel limpio, con la acción ya compilada.
      preparar: async (pagina, ayudas) => {
        await sesionEn("/panel")(pagina, ayudas);
        const libre = pagina.locator("li.rounded-2xl").filter({ has: pagina.getByRole("button", { name: /Tomar caso/i }) }).first();
        await libre.getByRole("button", { name: /Tomar caso/i }).click();
        await libre.getByText(/Tuyo/).first().waitFor({ state: "visible", timeout: 60000 }).catch(() => undefined);
        await restablecerCasosTomados();
        await ayudas.irA("/panel");
        await ayudas.esperar(500);
      },
      acciones: async (pagina, ayudas) => {
        // Se identifica LA tarjeta que se va a pulsar (por su título) y se sigue esa misma: la primera "Tuyo" de la
        // página puede ser un caso que ya estaba tomado desde la siembra, y eso no demuestra nada.
        const tarjetaLibre = pagina.locator("li.rounded-2xl").filter({ has: pagina.getByRole("button", { name: /Tomar caso/i }) }).first();
        const titulo = ((await tarjetaLibre.innerText()).split("\n").find((l) => l.trim().length > 12) ?? "").trim();
        const tarjeta = pagina.locator("li.rounded-2xl").filter({ hasText: titulo }).first();
        await acercar(pagina);
        const t0 = Date.now();
        await tarjeta.evaluate((e) => { e.style.outline = "4px solid #2dd4bf"; e.style.outlineOffset = "4px"; e.scrollIntoView({ block: "center", behavior: "smooth" }); });
        await ayudas.esperar(700);
        const boton = tarjeta.getByRole("button", { name: /Tomar caso/i });
        // La voz dice "pulsa Tomar caso" hacia los 3 s: el cursor llega al botón y el clic cae justo ahí, con la
        // tarjeta ya en "Asignado"/"Tuyo" cuando la voz lo dice (segunda mitad de la frase).
        await deslizarA(pagina, boton, 1500);
        // Hasta el clic la pantalla sigue viva (acercamiento + cursor recorriendo la tarjeta): sin tramo quieto.
        for (let i = 0; Date.now() < t0 + 2800; i++) {
          const c = await boton.boundingBox();
          if (c) await pagina.mouse.move(c.x + c.width / 2 + (i % 2 ? 40 : -40), c.y + c.height / 2 + (i % 3) * 6, { steps: 14 }).catch(() => undefined);
        }
        await detenerAcercamiento(pagina);
        await deslizarA(pagina, boton, 300);
        await ayudas.hastaSegundo(3.0);
        await pulsar(pagina);
        // Mientras el botón dice "Enviando" el servidor responde: la pantalla sigue en movimiento (acercamiento suave
        // y cursor en zigzag) en vez de quedar quieta.
        await acercar(pagina);
        let tomado = false;
        const espera = tarjeta.getByText(/Tuyo/).first().waitFor({ state: "visible", timeout: 20000 }).then(() => { tomado = true; });
        const zig = [[300, 300], [800, 380], [500, 520], [1000, 300]];
        for (let i = 0; !tomado && i < 60; i++) {
          const [x, y] = zig[i % zig.length];
          await pagina.mouse.move(x, y, { steps: 12 }).catch(() => undefined);
        }
        await espera;
        await detenerAcercamiento(pagina);
        // La tarjeta recién tomada se centra y el cursor va de "Asignado" a "Tuyo": la narración lo afirma y tiene que verse.
        await tarjeta.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "smooth" }));
        await ayudas.esperar(700);
        await tarjeta.getByText(/Asignado/i).first().hover({ timeout: 4000 }).catch(() => undefined);
        await ayudas.esperar(500);
        await tarjeta.getByText(/Tuyo/).first().hover({ timeout: 4000 }).catch(() => undefined);
        for (const dy of [40, -40]) await ayudas.scrollSuave(dy, 900);
      },
      narracion:
        "Una persona de la organización pulsa Tomar caso. El caso queda asignado a ella: la tarjeta pasa a Asignado y dice Tuyo.",
    },
    {
      tipo: "escritorio",
      ruta: "/panel/sugerencias",
      scriptInicial: OCULTAR_CORREOS,
      preparar: sesionEn("/panel/sugerencias"),
      acciones: async (pagina, ayudas) => {
        await pasear(pagina, ayudas, 1500);
        await ayudas.moverA(/cubre agua potable.*zona exacta.*prioridad alto/i);
        await pasear(pagina, ayudas, 13500);
      },
      narracion:
        "En sugerencias, Puente propone, con datos de ejemplo, qué organización podría atender cada necesidad y explica por qué: cubre agua potable, zona exacta, prioridad alta. Es una ayuda para ordenar el trabajo: está diseñado para que la asignación la decida una persona, no el sistema.",
    },
    {
      tipo: "escritorio",
      ruta: "/panel/zonas",
      scriptInicial: OCULTAR_CORREOS,
      preparar: sesionEn("/panel/zonas"),
      acciones: async (pagina, ayudas) => {
        await pasear(pagina, ayudas, 4500);
        await ayudas.moverA("capas estructurales");
        await pasear(pagina, ayudas, 8000);
      },
      narracion:
        "Y en zonas hay un ranking de dónde hay más necesidad. Hoy usa solo las solicitudes de ejemplo; los datos oficiales de pobreza y amenaza todavía no están cargados. Está pensado para decidir dónde mirar primero.",
    },
    {
      tipo: "escritorio",
      ruta: "/panel/relay/(sesión abierta de la copia local)",
      scriptInicial: OCULTAR_CORREOS,
      // El id sale de la base local y va en la URL: se lee aquí y la grabación es solo del contenido de la página.
      preparar: async (pagina, ayudas) => {
        await liberarCupoDeLogin();
        await entrarFueraDeCamara(pagina, ayudas);
        await ayudas.irA(`/panel/relay/${await idRelayAbierto()}`);
      },
      acciones: async (pagina, ayudas) => {
        await pasear(pagina, ayudas, 1500);
        await ayudas.moverA("no ves ni compartes");
        await pasear(pagina, ayudas, 27000);
      },
      narracion:
        "Aquí ves un hilo de ejemplo. Está diseñado para que la organización y la persona se escriban dentro de la web, sin que ninguna reciba el teléfono de la otra. La organización pregunta si siguen sin techo. La persona responde que son cuatro, con un niño pequeño. La organización contesta que está coordinando un refugio. Es una conversación de ejemplo, con datos ficticios: ningún caso es real, no hay personas reales detrás, no significa que ya funcione con personas reales y en esta grabación no se envía ningún mensaje.",
    },
    {
      tipo: "diapositiva",
      diapositiva: {
        etiqueta: "Panel de organizaciones",
        titulo: "Lo que falta",
        puntos: ["Sin organizaciones aliadas", "Sin convenios firmados", "Sin nadie atendiendo alertas"],
        pie: "Riesgo para la vida ahora: llama al 123",
      },
      narracion: "Lo que falta: hoy no hay organizaciones aliadas ni convenios firmados, y nadie atiende alertas. Tampoco hay personas reales usando Puente. Eso es trabajo de personas, no solo de código.",
    },
  ],
};

export default capitulo;
