// @ts-check
/**
 * Única fuente de verdad de constantes del generador de videos de presentación.
 * Cambiar un valor aquí lo cambia en grabador, compositor y verificaciones.
 */
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** Raíz del repositorio (resuelta desde este archivo; no hay rutas absolutas incrustadas). */
export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
/** Carpeta de salida (ignorada por git vía `test-results/`). */
export const SALIDA = resolve(RAIZ, "test-results/demo-video");
export const CACHE_VOZ = resolve(SALIDA, "cache/voz");
export const TMP = resolve(SALIDA, "tmp");

/** Sitio público por defecto; se puede cambiar con `--base=<url>` en generar.mjs. */
export const BASE_URL_POR_DEFECTO = "https://puente-ayuda.vercel.app";

export const LIENZO = { ancho: 1920, alto: 1080, fps: 30 };
/** Duración máxima de un video (s). El compositor FALLA si se pasa. */
export const LIMITE_SEGUNDOS = 180;

/**
 * Captura en alta resolución. Playwright graba el cuadro en píxeles CSS y NO sube el escalado de
 * `deviceScaleFactor` al video (medido: con dsf 2 el video salía a 1x en la esquina de un lienzo gris).
 * La salida es forzar el factor a nivel de navegador (`--force-device-scale-factor`): así el cuadro
 * grabado es 2x y el texto de la app sigue nítido cuando el teléfono se amplía en el lienzo.
 */
export const CAPTURA = { escala: 2, argsNavegador: ["--force-device-scale-factor=2"] };

/** Escenas móviles: viewport CSS de teléfono; `altoEnLienzo` = alto del teléfono en el lienzo de 1080. */
export const MOVIL = { ancho: 390, alto: 844, escala: CAPTURA.escala, altoEnLienzo: 1008, margenDerecho: 60 };
/**
 * Acercamiento (escena móvil con `camara: true`): la pantalla de la app ES la protagonista. `zona` es su
 * rectángulo en el lienzo y `anchoCss` la franja de la app que la llena (390 de ancho menos el margen de
 * la propia app); la cámara se desplaza en vertical hasta lo que se esté enfocando. Con 374 px CSS en
 * 1150 px de lienzo (3,07x), un texto de 16 px mide ~10 px al ver el video a 390 px de ancho.
 * `escala` = factor de captura (3 para que el recorte no se amplíe y salga borroso).
 */
export const CAMARA = { escala: 3, anchoCss: 374, zona: { ancho: 1150, alto: 1008, margenDerecho: 24, margenSuperior: 64 }, transicionS: 0.6 };
/** Panel de texto de las escenas con acercamiento: más angosto, letra más grande, líneas cortas. */
export const PANEL_CAMARA = { margenIzquierdo: 40, separacionConTelefono: 30, tamanoTitulo: 60, tamanoSubtitulo: 62, maxCaracteresTitulo: 19, maxCaracteresSubtitulo: 20 };
/** Escenas de escritorio y diapositivas (viewport CSS; el cuadro grabado es CAPTURA.escala veces mayor). */
export const ESCRITORIO = { ancho: 1280, alto: 720 };
/**
 * Zoom opcional de una escena de escritorio (campo `zoom`): se graba con un viewport CSS MÁS CHICO y de la misma
 * proporción, de modo que la app se ve más grande en el mismo rectángulo del lienzo (legibilidad en reproductor
 * pequeño). Tope: por debajo de ~910 px de ancho CSS la app cambia de punto de corte y deja de ser "escritorio".
 */
export const ZOOM_ESCRITORIO = { min: 1, max: 1.4 };
/**
 * Escritorio dentro del lienzo: se deja franja arriba para el rótulo de voz sintética y abajo para los
 * subtítulos, de modo que ninguno tape la página grabada (1472x828 = 1280x720 x 1,15).
 */
export const ESCRITORIO_EN_LIENZO = { ancho: 1472, alto: 828, margenSuperior: 68 };
/**
 * Franja superior fija con el rótulo de voz sintética. Es una franja propia (no se superpone a nada):
 * el contenido grabado empieza por debajo, así el rótulo siempre se ve y nunca tapa la app.
 * 40 px de fuente: el video se ve en un celular (a 390 px de ancho quedan unos 8 px).
 */
export const FRANJA_AVISO = { alto: 54, tamanoFuente: 40 };
/** Panel izquierdo de las escenas móviles (título del tema + subtítulo grande); el teléfono va a la derecha. */
export const PANEL_MOVIL = { margenIzquierdo: 70, separacionConTelefono: 70, tamanoTitulo: 58, tamanoSubtitulo: 48, maxCaracteresTitulo: 30 };

/** Reglas de planificación de escenas (ver lib/planificacion.mjs). */
export const PLAN = {
  /** Pantalla de APP congelada más allá de esto = error: el autor alarga la acción o parte la narración. */
  maxCongeladoAppS: 2.5,
  /** Diapositiva estática con narración: tope de duración. */
  maxDiapositivaS: 15,
  /** Zoom lento final de las diapositivas (1,00 -> este valor) para que no se vean muertas. */
  zoomDiapositiva: 1.04,
};

/** Peso máximo de cada MP4 (cabe en un envío de 30 MiB) y parámetros de la codificación final. */
export const PESO = { maxMiB: 28, audioKbps: 128, techoVideoKbps: 6000, margen: 0.94, reintentos: 3, reduccionPorReintento: 0.85 };

/** Subtítulos: una cláusula nunca se corta; un bloque son 2 líneas como máximo. */
export const SUBTITULOS = { maxCaracteresLinea: 42, maxLineas: 2 };

export const VOZ = { nombre: "es-CO-GonzaloNeural", lufs: -16, picoVerdadero: -1.5 };
/** Colchón de silencio al inicio de la narración y al final de la escena. */
export const NARRACION = { inicio: 0.2, cola: 0.2 };
/** Ralentización máxima permitida (nunca se acelera una grabación). */
export const MAX_RALENTIZACION = 1.1;

export const MARCA = { fondo: "0b1220", marco: "1b2a44", acento: "2dd4bf" };
export const DECLARA_VOZ = "Voz sintética (IA)";
export const AVISO_VOZ = `${DECLARA_VOZ} · Proyecto sin datos reales`;
/** Rótulo obligatorio sobre toda foto generada: lo pone la diapositiva, el capítulo no puede quitarlo. */
export const ROTULO_IMAGEN_IA = "Imagen hecha con IA · ilustración";

/**
 * Instancia local donde SÍ se pueden pulsar botones de entrada y escribir en formularios (datos de
 * siembra ficticios). Cualquier otra base (producción incluida) es de solo lectura para las ayudas.
 */
const BASE_LOCAL = /^http:\/\/(localhost|127\.0\.0\.1):39(2[1-9]|4[1-9])$/;
/** @param {string} url sin barra final */
export const esBaseLocal = (url) => BASE_LOCAL.test(url);

/**
 * Datos personales que NUNCA pueden quedar a la vista en una grabación (ver lib/privacidad.mjs).
 * Los números de emergencia tienen 3 dígitos y no casan con el patrón de teléfono; los correos
 * permitidos son los del propio proyecto (vacío = ninguno).
 */
export const PRIVACIDAD = { correosPermitidos: /** @type {string[]} */ ([]) };

/**
 * Cómo se LEEN en voz alta las siglas y números (solo la voz; los subtítulos conservan el texto original).
 * Orden irrelevante: se aplica primero la entrada más larga. Sensible a mayúsculas.
 * Por qué: "AGPL" y "SOS" se pronuncian como palabra ("sos" es voseo), y "123" se leía "ciento veintitrés".
 */
export const SIGLAS_VOZ = {
  "AGPL-3.0": "A G P L tres punto cero",
  AGPL: "A G P L",
  SOS: "ese o ese",
  UNGRD: "U N G R D",
  URL: "U R L",
  UI: "U I",
  IA: "I A",
  123: "uno dos tres",
  119: "uno uno nueve",
  132: "uno tres dos",
  144: "uno cuatro cuatro",
};

/** Candidatos de fuente en negrita para subtítulos (se copia a la carpeta de trabajo). */
export const FUENTES_CANDIDATAS = [
  process.env.DEMO_VIDEO_FUENTE ?? "",
  "C:/Windows/Fonts/arialbd.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
].filter(Boolean);
