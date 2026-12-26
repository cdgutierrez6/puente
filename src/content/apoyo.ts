/**
 * Contenido y reglas de /apoyar (T2.2). Una sola fuente de verdad para: el enlace de apoyo, los
 * montos de GitHub Sponsors, la meta pública y el formato del libro de fondos (data/fondos.csv).
 *
 * Reglas que este archivo protege (hay tests en src/app/(public)/apoyar/__tests__):
 *  - El único destino de dinero es GitHub Sponsors: Puente no cobra ni recibe pagos por su cuenta.
 *  - Los montos 3/10/25 USD ya existen en el perfil de Sponsors: se conservan, solo se añade.
 *  - Ninguna cifra sin fuente: la meta se calcula desde apoyo-hitos.ts (con fuente y fecha) y es
 *    `null` mientras no se apruebe publicarla; con `null` la página no dibuja barra de meta.
 *  - Los totales de la página salen del CSV versionado; no se escriben a mano en ningún sitio.
 */
import { LINEAS_DE_COSTO, type LineaDeCosto } from "./apoyo-hitos";
import { URL_REPOSITORIO, URL_SPONSORS, urlEnRepo } from "./enlaces-proyecto";

/** Enlaces: viven en enlaces-proyecto.ts (una sola fuente); se reexportan para no romper imports. */
export { URL_REPOSITORIO, URL_SPONSORS };

/** Archivo del libro de fondos, para que cualquiera pueda auditar los números. */
export const URL_LIBRO_EN_GITHUB = urlEnRepo("data/fondos.csv");

/** Montos existentes en el perfil de Sponsors. NO quitar ni cambiar: reducirlos sería borrar oferta. */
export const MONTOS_SPONSORS_USD = [3, 10, 25] as const;

/**
 * Identificador de cada nivel MENSUAL del perfil (leídos de la página pública de Sponsors el
 * 2026-12-26). Si en GitHub se borra o recrea un nivel, su id cambia y hay que actualizarlo aquí.
 */
const ID_NIVEL_SPONSORS: Record<(typeof MONTOS_SPONSORS_USD)[number], number> = { 3: 697032, 10: 697033, 25: 697037 };

/** Enlace que abre GitHub Sponsors con ese nivel ya elegido (GitHub pide iniciar sesión). */
export function urlNivelSponsors(monto: (typeof MONTOS_SPONSORS_USD)[number]): string {
  return `${URL_SPONSORS}/sponsorships?tier_id=${ID_NIVEL_SPONSORS[monto]}`;
}

/**
 * Tier para organizaciones. `precioUsd` es `null` porque el precio es una decisión pendiente del
 * dueño del proyecto (D9); inventar una cifra aquí sería publicar un dato sin fuente.
 */
export const TIER_ORGANIZACION: { precioUsd: number | null } = { precioUsd: null };

/**
 * Decisión del dueño del proyecto: ¿se publica ya la meta de costo estimado? Hasta que la apruebe
 * (propuesta en el informe de rendición), la meta sigue sin publicarse y la página no dibuja barra.
 * Cambiarla a `true` es la ÚNICA edición necesaria para activar la barra.
 */
export const PUBLICAR_META_MENSUAL: boolean = false;

/**
 * Meta mensual en centavos de USD: el costo ESTIMADO de infraestructura (no el gasto de hoy, que
 * es cero), calculado como suma de las líneas de apoyo-hitos.ts y nunca escrito a mano.
 * `null` = meta sin publicar: sin meta no hay barra (informe 12, sección 8.4).
 */
export function calcularMeta(publicar: boolean, lineas: readonly LineaDeCosto[]): number | null {
  return publicar ? lineas.reduce((total, l) => total + l.centavos, 0) : null;
}

export const META_COSTO_MENSUAL_CENTAVOS: number | null = calcularMeta(PUBLICAR_META_MENSUAL, LINEAS_DE_COSTO);

/* ------------------------------------------------------------------------------------------
 * Libro de fondos
 * ---------------------------------------------------------------------------------------- */

export type TipoMovimiento = "ingreso" | "gasto";

export interface Movimiento {
  /** AAAA-MM-DD */
  fecha: string;
  tipo: TipoMovimiento;
  concepto: string;
  fuente: string;
  /** Centavos de USD, entero: sumar decimales con coma flotante daría totales que no cuadran. */
  montoCentavos: number;
  comprobante: string;
}

export const ENCABEZADO_LIBRO = "fecha,tipo,concepto,fuente,monto_usd,comprobante";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MONTO = /^\d+(\.\d{1,2})?$/;

/** "12.5" -> 1250. Solo acepta punto decimal y hasta 2 decimales; lo demás es un error del libro. */
export function montoACentavos(texto: string): number {
  if (!MONTO.test(texto)) throw new Error(`Monto inválido en el libro de fondos: "${texto}"`);
  const [enteros, decimales = ""] = texto.split(".");
  return Number(enteros) * 100 + Number(decimales.padEnd(2, "0"));
}

/**
 * Lee el CSV del libro. Estricto a propósito: una fila mal formada rompe la prueba y el build en
 * vez de publicarse a medias, porque un libro de fondos dudoso es peor que ninguno.
 * No admite comas dentro de un campo: se escribe sin ellas.
 */
export function parsearLibro(csv: string): Movimiento[] {
  const lineas = csv.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lineas[0]?.trim() !== ENCABEZADO_LIBRO) {
    throw new Error(`El libro de fondos debe empezar por: ${ENCABEZADO_LIBRO}`);
  }
  return lineas.slice(1).map((linea, i) => {
    const campos = linea.split(",").map((c) => c.trim());
    const donde = `fila ${i + 2}`;
    if (campos.length !== 6) throw new Error(`Libro de fondos, ${donde}: se esperaban 6 columnas`);
    const [fecha, tipo, concepto, fuente, monto, comprobante] = campos;
    if (!FECHA.test(fecha)) throw new Error(`Libro de fondos, ${donde}: fecha inválida "${fecha}"`);
    if (tipo !== "ingreso" && tipo !== "gasto") throw new Error(`Libro de fondos, ${donde}: tipo inválido "${tipo}"`);
    if (!concepto || !fuente) throw new Error(`Libro de fondos, ${donde}: concepto y fuente son obligatorios`);
    if (tipo === "gasto" && !comprobante) throw new Error(`Libro de fondos, ${donde}: todo gasto lleva comprobante`);
    return { fecha, tipo, concepto, fuente, montoCentavos: montoACentavos(monto), comprobante };
  });
}

export interface ResumenLibro {
  ingresosCentavos: number;
  gastosCentavos: number;
  saldoCentavos: number;
  movimientos: number;
}

export function resumirLibro(movimientos: readonly Movimiento[]): ResumenLibro {
  const suma = (tipo: TipoMovimiento) =>
    movimientos.filter((m) => m.tipo === tipo).reduce((total, m) => total + m.montoCentavos, 0);
  const ingresosCentavos = suma("ingreso");
  const gastosCentavos = suma("gasto");
  return { ingresosCentavos, gastosCentavos, saldoCentavos: ingresosCentavos - gastosCentavos, movimientos: movimientos.length };
}

/** Ingresos de un mes ("AAAA-MM"), para comparar contra la meta mensual cuando exista. */
export function ingresosDelMes(movimientos: readonly Movimiento[], mes: string): number {
  return movimientos
    .filter((m) => m.tipo === "ingreso" && m.fecha.startsWith(mes))
    .reduce((total, m) => total + m.montoCentavos, 0);
}

/** Fecha (AAAA-MM-DD) del último movimiento del libro, o `null` si está vacío. Dato, no texto a mano. */
export function ultimaFechaDelLibro(movimientos: readonly Movimiento[]): string | null {
  return movimientos.reduce<string | null>((max, m) => (max === null || m.fecha > max ? m.fecha : max), null);
}

const FORMATO_USD = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 123456 -> "1.234,56 USD" (formato es-CO). */
export function formatearUsd(centavos: number): string {
  return `${FORMATO_USD.format(centavos / 100)} USD`;
}

/* ------------------------------------------------------------------------------------------
 * Textos
 * ---------------------------------------------------------------------------------------- */

/** Aviso permanente de /apoyar. Si se cambia, cambia en la página y en el test a la vez. */
export const AVISO_NO_ES_DONAR_A_DAMNIFICADOS =
  "Apoyar el software no es donar a damnificados. Tu aporte está pensado para mantener en pie a Puente (por ejemplo servidores y, si alcanza, revisiones y traducciones). No llega a las personas afectadas por un desastre.";

/** Frase de /ayudar, acotada: dice a quién nunca se le pide dinero y dónde vive el apoyo opcional. */
export const FRASE_AYUDAR_NUNCA_PIDE_DINERO =
  "Puente nunca te pedirá dinero ni datos de pago si eres una persona afectada o una voluntaria. El apoyo al software es opcional y vive aparte.";

export const DESTINOS_PREVISTOS: readonly string[] = [
  "Servidores y base de datos de la demostración.",
  "Verificaciones automáticas del código en cada cambio.",
  "Una revisión de seguridad hecha por alguien ajeno al proyecto.",
  "Asesoría de un abogado sobre datos personales y condiciones de uso.",
  "Traducciones revisadas por hablantes nativos.",
  "Pruebas con organizaciones de ayuda y simulacros.",
];

export const LO_QUE_TU_DINERO_NO_HACE: readonly string[] = [
  "No da acceso a casos ni a datos de personas.",
  "No cambia a quién se atiende primero.",
  "No es una inversión ni da derechos sobre el proyecto.",
  "No es una donación a damnificados.",
  "No compra soporte privado, ni prioridad, ni garantía de fechas o de resultados en emergencias reales.",
];

export const FORMAS_SIN_DINERO: readonly string[] = [
  "Dar una estrella al código en GitHub.",
  "Contar un problema o proponer una mejora.",
  "Traducir textos, con alguien que los revise.",
  "Probar la demostración y decirnos qué no se entiende.",
  "Presentarnos a una organización que coordine ayuda.",
];
