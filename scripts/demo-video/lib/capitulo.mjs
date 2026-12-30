// @ts-check
/**
 * Contrato de un capítulo y su validación. Un capítulo es la ÚNICA fuente de verdad de un video:
 * escenas, acciones de navegador y narración viven juntas en capitulos/<id>.mjs.
 */

/**
 * @typedef {object} Escena
 * @property {"movil" | "escritorio" | "diapositiva"} tipo
 * @property {string} [ruta] ruta de la demo (p. ej. "/sos"); no aplica a diapositivas
 * @property {(pagina: import("playwright").Page, ayudas: import("./ayudas.mjs").Ayudas) => Promise<void>} [acciones]
 * @property {import("./diapositivas.mjs").Diapositiva} [diapositiva] contenido si tipo = "diapositiva"
 * @property {string} [css] CSS inyectado ANTES de pintar (oculta números/enlaces que no deben verse; sin parpadeo)
 * @property {string} [scriptInicial] JS inyectado en cada documento de la escena (p. ej. para tapar datos que no deben verse)
 * @property {(pagina: import("playwright").Page, ayudas: import("./ayudas.mjs").Ayudas) => Promise<void>} [preparar]
 *   pasos previos que NO salen en el video (se recortan): p. ej. iniciar sesión. Si existe, es dueño de la
 *   navegación inicial (el grabador no abre `ruta`)
 * @property {string} [initScript] JS que se inyecta ANTES de cargar la página (p. ej. ocultar teléfonos sin que se vean al cargar)
 * @property {number} [zoom] solo escritorio, 1-1.4 (ver ZOOM_ESCRITORIO): la app se graba con un viewport más chico y se ve más grande en el mismo rectángulo; por defecto 1
 * @property {boolean} [camara] solo móvil: la app ocupa casi todo el lienzo y la cámara sigue lo que se enfoca (lib/camara.mjs)
 * @property {string} narracion texto que lee la voz sintética
 * @property {string} [subtitulo] texto en pantalla; por defecto, la narración (los subtítulos conservan siglas como "AGPL"; la voz las deletrea)
 * @property {string} [base] URL base de ESTA escena (otra instancia local, p. ej. con otro PUENTE_MODO); pisa la del capítulo
 * @property {string} [userAgent] agente de navegador de la escena (p. ej. el de un iPhone, para ver sus pasos de instalación)
 * @property {{ latitude: number, longitude: number, accuracy?: number }} [ubicacion] ubicación DE EJEMPLO que se concede a la escena
 * @property {string} [titulo] título del tema en el panel izquierdo de las escenas móviles; por defecto, el título del capítulo
 */

import { DECLARA_VOZ, esBaseLocal, ZOOM_ESCRITORIO } from "./config.mjs";

/**
 * @typedef {object} Capitulo
 * @property {string} id nombre del archivo de salida (solo [a-z0-9-])
 * @property {string} titulo
 * @property {string} [base] URL base propia del capítulo (p. ej. instancia local); pisa --base. Solo http://localhost:39xx
 * @property {() => Promise<void>} [antes] se ejecuta una vez antes de grabar (p. ej. dejar la base local en su estado de siembra)
 * @property {string[]} [oculta] lo que ESTE capítulo tapa en pantalla (p. ej. "enlaces de apoyo"); se declara en su
 *   .descripcion.txt. Vacío/ausente = no tapa nada. Si añades css/scriptInicial/initScript que ocultan algo, decláralo aquí
 * @property {string} [aviso] texto de la franja superior fija (por defecto AVISO_VOZ); debe seguir declarando la voz sintética
 * @property {boolean} [soloPrueba] si es true, `generar.mjs todos` lo omite
 * @property {Escena[]} escenas
 */

const TIPOS = ["movil", "escritorio", "diapositiva"];

/**
 * Lanza un Error con TODOS los problemas encontrados (no solo el primero).
 * @param {unknown} candidato
 * @returns {Capitulo}
 */
export function validarCapitulo(candidato) {
  /** @type {string[]} */
  const problemas = [];
  const c = /** @type {Partial<Capitulo>} */ (candidato ?? {});
  if (!c.id || !/^[a-z0-9-]+$/.test(c.id)) problemas.push("id inválido (solo a-z, 0-9 y guion)");
  if (!c.titulo) problemas.push("falta titulo");
  if (c.base !== undefined && !esBaseLocal(c.base)) problemas.push("base solo puede ser una instancia local 3921-3929 / 3941-3949");
  if (c.oculta !== undefined && (!Array.isArray(c.oculta) || c.oculta.some((o) => typeof o !== "string" || !o.trim()))) problemas.push("oculta debe ser una lista de textos no vacíos");
  if (c.aviso !== undefined && !String(c.aviso).includes(DECLARA_VOZ)) problemas.push(`aviso debe incluir "${DECLARA_VOZ}"`);
  if (!Array.isArray(c.escenas) || c.escenas.length === 0) problemas.push("escenas vacías");
  (c.escenas ?? []).forEach((e, i) => {
    if (!TIPOS.includes(e.tipo)) problemas.push(`escena ${i + 1}: tipo inválido`);
    if (e.base !== undefined && !esBaseLocal(e.base)) problemas.push(`escena ${i + 1}: base solo puede ser una instancia local 3921-3929 / 3941-3949`);
    if (e.diapositiva?.imagen !== undefined && !/^[a-z0-9-]+\.webp$/.test(e.diapositiva.imagen)) problemas.push(`escena ${i + 1}: imagen debe ser un .webp de public/portada`);
    if (!e.narracion?.trim()) problemas.push(`escena ${i + 1}: falta narracion`);
    if (e.zoom !== undefined && (e.tipo !== "escritorio" || !(e.zoom >= ZOOM_ESCRITORIO.min && e.zoom <= ZOOM_ESCRITORIO.max))) problemas.push(`escena ${i + 1}: zoom solo en escritorio y entre ${ZOOM_ESCRITORIO.min} y ${ZOOM_ESCRITORIO.max}`);
    if (e.camara && e.tipo !== "movil") problemas.push(`escena ${i + 1}: camara solo en escenas móviles`);
    if (e.tipo === "diapositiva" && !e.diapositiva) problemas.push(`escena ${i + 1}: falta diapositiva`);
    if (e.tipo !== "diapositiva" && !e.ruta) problemas.push(`escena ${i + 1}: falta ruta`);
  });
  if (problemas.length) throw new Error(`Capítulo "${c.id ?? "?"}" inválido:\n - ${problemas.join("\n - ")}`);
  return /** @type {Capitulo} */ (c);
}
