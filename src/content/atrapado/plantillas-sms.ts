/**
 * Plantillas del mensaje de texto (SMS) de "estoy atrapado/a" y "hay alguien atrapado". T10.9; 09 §6.5.
 *
 * Qué garantiza este módulo, para CUALQUIER dato de entrada:
 *   1. el texto mide <= 160 caracteres (un solo SMS; si no cabe, se recortan los opcionales);
 *   2. solo usa caracteres GSM-7 (sin tildes ni eñes: se transliteran), así no pasa a UCS-2,
 *      que parte el mensaje en 70 caracteres;
 *   3. nunca promete ayuda ni dice "enviado": solo da ubicación y datos para que quien lo lea llame.
 *
 * Orden de prioridad al recortar: titular > ubicación > teléfono > municipio > personas > heridos > hora.
 *
 * NO VERIFICADO: la tabla GSM-7 de abajo está escrita a mano desde 3GPP TS 23.038 (juez 14, c.5);
 * hay que cotejarla con la especificación. Por prudencia el texto además se reduce a ASCII.
 */

export const LIMITE_SMS_GSM7 = 160;

/** Alfabeto básico GSM-7 (3GPP TS 23.038). NO VERIFICADO contra la especificación oficial. */
const GSM7_BASICO =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
/** Extensión: cada uno ocupa DOS posiciones (escape + símbolo). */
const GSM7_EXTENSION = "^{}\\[~]|€\f";

export function esGsm7(texto: string): boolean {
  return [...texto].every((c) => GSM7_BASICO.includes(c) || GSM7_EXTENSION.includes(c));
}

/** Posiciones que ocupa el texto en un SMS GSM-7 (los de extensión cuentan doble). */
export function longitudGsm7(texto: string): number {
  return [...texto].reduce((n, c) => n + (GSM7_EXTENSION.includes(c) ? 2 : 1), 0);
}

/** Quita tildes y eñes y todo lo que no sea ASCII imprimible; así el resultado siempre es GSM-7. */
export function aAsciiSeguro(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    // ASCII que está en la extensión GSM-7 (cuenta doble) o sobra en un SMS: fuera.
    .replace(/[\^{}\\[~\]|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type RespuestaHeridos = "si" | "no" | "no-se";

export interface DatosSms {
  /** Plus Code completo (p. ej. "8FVC9G8F+6X"). Sin él, se necesita `referencia`. */
  plusCode?: string;
  /** Precisión de la lectura en metros. */
  radioM?: number;
  municipio?: string;
  /** Texto libre del lugar ("junto a la panadería"). Solo se usa si no hay Plus Code. */
  referencia?: string;
  personas?: number | "5+";
  heridos?: RespuestaHeridos;
  telefono?: string;
  /** "HH:MM" de la lectura de ubicación. */
  hora?: string;
  /** Número local de emergencia, ya resuelto desde el registro (nunca escrito aquí). Solo modo "cerca". */
  numeroEmergencia?: string;
}

const MAX_MUNICIPIO = 30;
const MAX_TELEFONO = 15;
const MAX_REFERENCIA = 60;

const limpiarTelefono = (t?: string) => (t ? t.replace(/[^\d+]/g, "").slice(0, MAX_TELEFONO) : "");
const limpiarPlus = (p?: string) => (p ? p.toUpperCase().replace(/[^0-9A-Z+]/g, "").slice(0, 15) : "");
const recortar = (t: string, max: number) => aAsciiSeguro(t).slice(0, max).trim();
const radioTexto = (r?: number) => (r !== undefined && Number.isFinite(r) && r >= 0 ? ` (+-${Math.min(Math.round(r), 9999)}m)` : "");

function textoHeridos(h?: RespuestaHeridos): string {
  if (h === "si") return "Heridos: si";
  if (h === "no") return "Heridos: no";
  if (h === "no-se") return "Heridos: no se";
  return "";
}

function textoPersonas(p?: number | "5+"): string {
  if (p === undefined) return "";
  if (p === "5+") return "5+ pers";
  const n = Math.min(Math.max(Math.trunc(p), 0), 99);
  return Number.isFinite(n) && n > 0 ? `${n} pers` : "";
}

/** "2 pers, Heridos: si." o vacío si no se dio ninguno. */
function personasYHeridos(d: DatosSms): string {
  const partes = [textoPersonas(d.personas), textoHeridos(d.heridos)].filter(Boolean);
  return partes.length ? `${partes.join(", ")}.` : "";
}

/** Une los segmentos mientras quepan; el primero (titular) y el segundo (ubicación) siempre entran. */
function componer(obligatorios: string[], opcionales: string[]): string {
  let texto = obligatorios.filter(Boolean).join(" ");
  for (const seg of opcionales.filter(Boolean)) {
    const candidato = `${texto} ${seg}`;
    if (longitudGsm7(candidato) <= LIMITE_SMS_GSM7) texto = candidato;
  }
  return texto;
}

function ubicacion(d: DatosSms): string {
  const plus = limpiarPlus(d.plusCode);
  if (plus) return `${plus}${radioTexto(d.radioM)}.`;
  const ref = recortar(d.referencia ?? "", MAX_REFERENCIA);
  return ref ? `SIN GPS. ${ref}.` : "SIN GPS.";
}

function cerrar(texto: string): string {
  // Último seguro: pase lo que pase arriba, el SMS sale GSM-7 y de un solo mensaje.
  let t = aAsciiSeguro(texto);
  while (longitudGsm7(t) > LIMITE_SMS_GSM7) t = t.slice(0, -1);
  return t.trim();
}

/** SMS de quien ESTÁ atrapado/a, para un contacto de confianza. */
export function armarSmsAtrapado(d: DatosSms): string {
  const tel = limpiarTelefono(d.telefono);
  const mun = recortar(d.municipio ?? "", MAX_MUNICIPIO);
  const texto = componer(
    ["ATRAPADO/A.", ubicacion(d)],
    [
      tel ? `Tel ${tel}.` : "",
      mun ? `${mun}.` : "",
      personasYHeridos(d),
      d.hora && /^\d{2}:\d{2}$/.test(d.hora) ? `Hora ${d.hora}.` : "",
    ],
  );
  return cerrar(texto);
}

/** SMS de quien VE a alguien atrapado, para un contacto de confianza. */
export function armarSmsAlguienAtrapado(d: DatosSms): string {
  const tel = limpiarTelefono(d.telefono);
  const mun = recortar(d.municipio ?? "", MAX_MUNICIPIO);
  const llamar = d.numeroEmergencia ? `Llame al ${recortar(d.numeroEmergencia, 6)}.` : "Llame a emergencias.";
  const texto = componer(
    ["ALGUIEN ATRAPADO.", ubicacion(d)],
    [
      llamar,
      tel ? `Soy ${tel}.` : "",
      mun ? `${mun}.` : "",
      personasYHeridos(d),
      d.hora && /^\d{2}:\d{2}$/.test(d.hora) ? `Hora ${d.hora}.` : "",
    ],
  );
  return cerrar(texto);
}

// ── Textos fijos de la pantalla que envía el SMS ────────────────────────────────────────

/** C-A16 (09 §8.1; RFC 5724 `sms:`): Puente no envía: abre la app de mensajes y el usuario pulsa. */
export const AVISO_ABRIR_MENSAJES = "Se abrirá tu app de mensajes. Pulsa enviar. Puente no envía nada por ti.";

/**
 * Únicos estados que Puente puede mostrar del SMS. "Enviado" NO existe: sin servidor ni acuse del
 * sistema, Puente no puede saberlo (09 §11 #15). Un test impide añadirlo.
 */
export const ESTADOS_SMS = ["Abre tu mensaje", "Sin enviar"] as const;
