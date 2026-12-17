import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Cifrado de PII en reposo: AES-256-GCM con `node:crypto` (cero dependencias).
 *
 * Sobre (todo en base64url, separado por puntos):   v1.<kid>.<iv>.<tag>.<ct>
 *   - kid: identifica CON QUÉ clave se cifró → permite rotar (se descifra con la del sobre, se
 *     cifra siempre con la activa).
 *   - iv:  12 bytes aleatorios NUEVOS en cada cifrado (reusar IV con la misma clave rompe GCM).
 *   - tag: 16 bytes de autenticación.
 *   - AAD: `tabla.columna.<idDueño>` (ver `aadPii`). No viaja en el sobre: el llamador lo
 *     reconstruye desde la fila, así copiar un sobre a OTRA fila o columna falla la autenticación.
 *
 * QUÉ protege: volcados/backups de la BD y lectura por SQL. QUÉ NO: el compromiso del proyecto de
 * Vercel (quien lee las env vars lee la clave). Perder PII_ENC_KEYS = perder los datos cifrados.
 *
 * Migración perezosa: un valor que NO tiene forma de sobre se considera dato legado en claro y
 * `Cifrador.descifrar` lo devuelve tal cual; todo lo que se escribe desde ahora va cifrado.
 *
 * Este archivo es PURO (sin lib/): la regla de dependencia core → lib está congelada en
 * `core/__tests__/arquitectura.test.ts`. Los servicios reciben un `Cifrador` por DI.
 */

const VERSION = "v1";
const BYTES_CLAVE = 32;
const BYTES_IV = 12;
const BYTES_TAG = 16;

/** Forma exacta de un sobre. Estricta a propósito: un texto legado "v1.2 de..." no debe confundirse. */
const FORMA_SOBRE = /^v1\.[A-Za-z0-9_-]{1,32}\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]*$/;

export type CodigoCifrado = "SOBRE_INVALIDO" | "KID_DESCONOCIDO" | "AUTENTICACION_FALLIDA" | "CONFIG_INVALIDA";

/** Los mensajes nombran el motivo, NUNCA el valor ni la clave: terminan en logs. */
export class CifradoError extends Error {
  constructor(readonly codigo: CodigoCifrado, mensaje: string) {
    super(mensaje);
    this.name = "CifradoError";
  }
}

export interface ConfigCifrado {
  /** kid → clave de 32 bytes. */
  readonly claves: ReadonlyMap<string, Buffer>;
  /** kid con el que se cifra lo nuevo; debe existir en `claves`. */
  readonly kidActivo: string;
}

/** `true` si el valor tiene forma de sobre v1 (no valida que se pueda descifrar). */
export function esSobreCifrado(valor: string): boolean {
  return FORMA_SOBRE.test(valor);
}

/** AAD canónico. `idDueno` es el casoId (o el id de la sesión para `relay_message`). */
export function aadPii(tabla: string, columna: string, idDueno: string): string {
  return `${tabla}.${columna}.${idDueno}`;
}

export function cifrar(plano: string, aad: string, config: ConfigCifrado): string {
  const clave = config.claves.get(config.kidActivo);
  if (!clave) throw new CifradoError("KID_DESCONOCIDO", "El kid activo no está en la configuración de claves");
  const iv = randomBytes(BYTES_IV);
  const cifrador = createCipheriv("aes-256-gcm", clave, iv);
  cifrador.setAAD(Buffer.from(aad, "utf8"));
  const ct = Buffer.concat([cifrador.update(plano, "utf8"), cifrador.final()]);
  const tag = cifrador.getAuthTag();
  return [VERSION, config.kidActivo, iv.toString("base64url"), tag.toString("base64url"), ct.toString("base64url")].join(".");
}

export function descifrar(sobre: string, aad: string, config: ConfigCifrado): string {
  if (!esSobreCifrado(sobre)) throw new CifradoError("SOBRE_INVALIDO", "El valor no tiene forma de sobre v1");
  const [, kid, ivB64, tagB64, ctB64] = sobre.split(".");
  const clave = config.claves.get(kid);
  // Falla CERRADO: un kid retirado de la config no se "adivina" con otra clave.
  if (!clave) throw new CifradoError("KID_DESCONOCIDO", "El sobre usa una clave que no está configurada");
  const iv = Buffer.from(ivB64, "base64url");
  const tag = Buffer.from(tagB64, "base64url");
  if (iv.length !== BYTES_IV || tag.length !== BYTES_TAG) {
    throw new CifradoError("SOBRE_INVALIDO", "IV o tag con longitud inválida");
  }
  try {
    const descifrador = createDecipheriv("aes-256-gcm", clave, iv);
    descifrador.setAAD(Buffer.from(aad, "utf8"));
    descifrador.setAuthTag(tag);
    return Buffer.concat([descifrador.update(Buffer.from(ctB64, "base64url")), descifrador.final()]).toString("utf8");
  } catch {
    // Texto alterado, tag alterado, AAD de otra fila o clave equivocada: indistinguibles a propósito.
    throw new CifradoError("AUTENTICACION_FALLIDA", "El sobre no pasó la autenticación (alterado o de otra fila)");
  }
}

/**
 * Lo que consumen los servicios. `cifrar` sin claves devuelve el texto tal cual (solo válido en
 * PUENTE_MODO=demo; piloto/producción exigen PII_ENC_KEYS en el arranque, ver lib/env). `descifrar`
 * acepta dato legado en claro, pero si recibe un sobre sin claves LANZA: no se entrega basura.
 */
export interface Cifrador {
  readonly activo: boolean;
  cifrar(plano: string, aad: string): string;
  /** Acepta `null`/`undefined` para columnas opcionales. */
  descifrar(valor: string, aad: string): string;
}

export function crearCifrador(config: ConfigCifrado | null): Cifrador {
  return {
    activo: config !== null,
    cifrar: (plano, aad) => (config ? cifrar(plano, aad, config) : plano),
    descifrar(valor, aad) {
      if (!esSobreCifrado(valor)) return valor; // migración perezosa: legado en claro
      if (!config) throw new CifradoError("KID_DESCONOCIDO", "Hay datos cifrados pero no hay claves configuradas");
      return descifrar(valor, aad, config);
    },
  };
}

/** Variante para columnas opcionales: `null` entra, `null` sale. */
export function cifrarOpcional(c: Cifrador, plano: string | null | undefined, aad: string): string | null {
  return plano == null ? null : c.cifrar(plano, aad);
}
export function descifrarOpcional(c: Cifrador, valor: string | null | undefined, aad: string): string | null {
  return valor == null ? null : c.descifrar(valor, aad);
}

/**
 * Parsea PII_ENC_KEYS (JSON {"<kid>":"<base64 de 32 bytes>"}) + PII_ENC_ACTIVE_KID. Devuelve null
 * si no hay claves (modo demo). Lanza CONFIG_INVALIDA si hay claves mal formadas: lib/env ya las
 * valida al arrancar; aquí se repite porque este módulo no puede importar lib/ y nunca debe
 * aceptar una clave corta en silencio.
 */
export function configDesdeValores(keysJson: string | undefined, kidActivo: string | undefined): ConfigCifrado | null {
  if (!keysJson) return null;
  let crudo: unknown;
  try {
    crudo = JSON.parse(keysJson);
  } catch {
    throw new CifradoError("CONFIG_INVALIDA", "PII_ENC_KEYS no es JSON válido");
  }
  if (typeof crudo !== "object" || crudo === null || Array.isArray(crudo)) {
    throw new CifradoError("CONFIG_INVALIDA", "PII_ENC_KEYS debe ser un objeto kid → clave");
  }
  const claves = new Map<string, Buffer>();
  for (const [kid, valor] of Object.entries(crudo)) {
    const bytes = typeof valor === "string" ? Buffer.from(valor, "base64") : null;
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(kid) || !bytes || bytes.length !== BYTES_CLAVE) {
      throw new CifradoError("CONFIG_INVALIDA", `La clave del kid "${kid}" es inválida (32 bytes en base64)`);
    }
    claves.set(kid, bytes);
  }
  if (!kidActivo || !claves.has(kidActivo)) {
    throw new CifradoError("CONFIG_INVALIDA", "PII_ENC_ACTIVE_KID ausente o no está en PII_ENC_KEYS");
  }
  return { claves, kidActivo };
}

let cifradorDeEntornoCache: Cifrador | null = null;

/**
 * Cifrador por defecto de los servicios: lee las MISMAS variables que valida lib/env (se leen de
 * `process.env` y no vía lib/env solo para no ampliar la deuda core → lib). Memoizado.
 * Los tests inyectan su propio `Cifrador` y no pasan por aquí.
 */
export function cifradorDeEntorno(): Cifrador {
  if (!cifradorDeEntornoCache) {
    cifradorDeEntornoCache = crearCifrador(configDesdeValores(process.env.PII_ENC_KEYS, process.env.PII_ENC_ACTIVE_KID));
  }
  return cifradorDeEntornoCache;
}

/** Solo para tests: fuerza a releer el entorno. */
export function reiniciarCifradorDeEntornoParaTests(): void {
  cifradorDeEntornoCache = null;
}
