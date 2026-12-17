/**
 * Lint de mensajes que una ORGANIZACIÓN envía a una víctima por el relay.
 *
 * Por qué existe: el relay entrega texto libre a personas en emergencia. La amenaza realista no
 * es un atacante técnico sino una "organización" que aprovecha el canal para cobrar o para sacar
 * a la víctima de la plataforma (enlace externo, número de cuenta, Nequi, "consigne un anticipo").
 * Una org verificada no tiene motivo legítimo para ninguna de esas tres cosas dentro de una
 * emergencia, así que el mensaje se RECHAZA (no se marca para revisión posterior: para entonces
 * la víctima ya lo leyó).
 *
 * Es una heurística, no un filtro de contenido perfecto: cubre el patrón de estafa más común y
 * deja el resto a la verificación de la org y al registro de auditoría. Los falsos positivos se
 * minimizan con una allowlist de dominios y con la negación ("no tiene que pagar nada" pasa).
 * El comportamiento está fijado por `__tests__/lint-mensaje.test.ts` (positivos y negativos).
 *
 * Función pura: sin BD, sin reloj, sin logging (el servicio decide qué registrar).
 */

export type RazonLint = "URL_NO_PERMITIDA" | "DATOS_DE_PAGO" | "VERBO_DE_COBRO";

export type ResultadoLint = { ok: true } | { ok: false; razones: RazonLint[] };

/**
 * Dominios a los que una org puede enlazar. Coincide el dominio exacto o cualquier subdominio.
 * Solo entidades públicas colombianas de gestión del riesgo: ampliar es una decisión de producto.
 */
export const DOMINIOS_PERMITIDOS_DEFECTO: readonly string[] = ["gov.co"];

// ── URLs ──────────────────────────────────────────────────────────────────────

/** Sufijos que delatan un dominio escrito sin esquema ("bit.ly/x", "mipagina.com"). */
const TLDS_COMUNES = [
  "com", "net", "org", "co", "io", "me", "ly", "link", "app", "xyz", "info", "biz",
  "site", "online", "click", "top", "gl", "page", "store", "shop", "club", "live",
];

const REGEX_URL = new RegExp(
  [
    "https?:\\/\\/[^\\s<>\"']+", // con esquema
    "www\\.[^\\s<>\"']+", // con www
    `\\b(?:[a-z0-9-]+\\.)+(?:${TLDS_COMUNES.join("|")})\\b(?:\\/[^\\s<>"']*)?`, // dominio pelado
  ].join("|"),
  "gi",
);

/** Extrae el host de lo que capturó REGEX_URL, sin esquema, credenciales, puerto ni ruta. */
function hostDe(candidato: string): string {
  const sinEsquema = candidato.replace(/^https?:\/\//i, "");
  const sinRuta = sinEsquema.split(/[\/?#]/)[0] ?? "";
  const sinCredenciales = sinRuta.includes("@") ? sinRuta.slice(sinRuta.lastIndexOf("@") + 1) : sinRuta;
  return sinCredenciales.replace(/:\d+$/, "").replace(/^www\./i, "").toLowerCase();
}

function hostPermitido(host: string, permitidos: readonly string[]): boolean {
  return permitidos.some((d) => host === d || host.endsWith(`.${d}`));
}

function hayUrlNoPermitida(texto: string, permitidos: readonly string[]): boolean {
  const coincidencias = texto.match(REGEX_URL) ?? [];
  return coincidencias.some((c) => !hostPermitido(hostDe(c), permitidos));
}

// ── Datos de pago ─────────────────────────────────────────────────────────────

/** Medios de pago y entidades: por sí solos no bloquean ("no hace falta Nequi"); sí con un número. */
const MEDIOS_DE_PAGO =
  /\b(nequi|daviplata|bancolombia|davivienda|bbva|bre-b|efecty|cuenta\s+de\s+ahorros?|cuenta\s+corriente|numero\s+de\s+cuenta|n[ou]\.?\s*de\s+cuenta)\b/;

/**
 * Colapsa dígitos separados por espacio, punto o guion ("300 123 45-67" → "3001234567"). Sin esto,
 * escribir el número con espacios evadiría la detección trivialmente.
 */
function colapsarDigitos(texto: string): string {
  return texto.replace(/(?<=\d)[ .\-]+(?=\d)/g, "");
}

const SECUENCIA_LARGA = /\d{7,}/;
/** Un número de cuenta bancaria típico: 11 o más dígitos aunque no se nombre el banco. */
const SECUENCIA_DE_CUENTA = /\d{11,}/;

function hayDatosDePago(texto: string): boolean {
  const compacto = colapsarDigitos(texto);
  if (SECUENCIA_DE_CUENTA.test(compacto)) return true;
  return MEDIOS_DE_PAGO.test(texto) && SECUENCIA_LARGA.test(compacto);
}

// ── Verbos de cobro ───────────────────────────────────────────────────────────

const VERBOS_DE_COBRO = new RegExp(
  [
    "consign(?:e|a|ar|en|ue|uen|amos)",
    "deposit(?:e|a|ar|en)",
    "transfi(?:era|eran|ere|eren)",
    "transferir",
    "gir(?:e|a|ar|en)\\s+(?:el|la|los|las|un|una|su|sus|dinero|plata|\\$)",
    "pag(?:ue|uen|a|ar|as)",
    "abon(?:e|en|ar|a)",
    "cobr(?:o|ar|amos|a|an|arle|arles)",
    "cuota\\s+de\\s+(?:inscripcion|ingreso|reserva|gestion|recuperacion)",
    "anticipo",
    "(?:mande|mandeme|envie|envieme|envien|enviar|mandar)\\s+(?:el\\s+|la\\s+|un\\s+|una\\s+)?(?:dinero|plata|pesos|efectivo|recarga)",
  ]
    .map((p) => `\\b(?:${p})\\b`)
    .join("|"),
  "g",
);

/** Cuántos caracteres hacia atrás se miran buscando un negador ("no tiene que pagar"). */
const VENTANA_NEGACION = 28;
const NEGADORES = /\b(no|nunca|jamas|sin|ni|tampoco)\b/;

function hayVerboDeCobro(texto: string): boolean {
  for (const m of texto.matchAll(VERBOS_DE_COBRO)) {
    const antes = texto.slice(Math.max(0, (m.index ?? 0) - VENTANA_NEGACION), m.index);
    // La negación se corta en el último signo de puntuación: "No hay costo. Pague hoy" SÍ cobra.
    const mismaOracion = antes.split(/[.!?;\n]/).pop() ?? "";
    if (!NEGADORES.test(mismaOracion)) return true;
  }
  return false;
}

// ── API ───────────────────────────────────────────────────────────────────────

/** Minúsculas, sin tildes y con formas compatibles unificadas (dígitos de ancho completo, etc.). */
function normalizar(texto: string): string {
  return texto.normalize("NFKC").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export interface OpcionesLint {
  /** Dominios enlazables (exacto o subdominio). Por defecto, DOMINIOS_PERMITIDOS_DEFECTO. */
  dominiosPermitidos?: readonly string[];
}

/** Evalúa el cuerpo de un mensaje de org. Devuelve TODAS las razones, sin repetir, en orden fijo. */
export function evaluarMensajeOrg(cuerpo: string, opciones: OpcionesLint = {}): ResultadoLint {
  const texto = normalizar(cuerpo);
  const permitidos = (opciones.dominiosPermitidos ?? DOMINIOS_PERMITIDOS_DEFECTO).map((d) => d.toLowerCase());

  const razones: RazonLint[] = [];
  if (hayUrlNoPermitida(texto, permitidos)) razones.push("URL_NO_PERMITIDA");
  if (hayDatosDePago(texto)) razones.push("DATOS_DE_PAGO");
  if (hayVerboDeCobro(texto)) razones.push("VERBO_DE_COBRO");
  return razones.length === 0 ? { ok: true } : { ok: false, razones };
}
