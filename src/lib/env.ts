import { z } from "zod";

/**
 * Validación de configuración FAIL-FAST (REGLA de arquitectura #4).
 * El proceso no debe arrancar con secrets/config inválidos: `instrumentation.ts` llama a
 * `getServerEnv()` al arrancar el servidor Node, así un entorno roto falla en el deploy y no en
 * la primera petición de un ciudadano.
 *
 * Esta es la ÚNICA fuente de verdad de la configuración: ningún otro módulo debe leer
 * `process.env` para valores de negocio.
 *
 * ANTHROPIC_API_KEY es OPCIONAL a propósito: si falta, el triage degrada al fallback
 * determinista por reglas (core/triage) — nunca se cae el intake.
 *
 * Los mensajes de error nombran la variable y la regla, NUNCA el valor recibido: los logs de
 * arranque de Vercel no deben filtrar secretos.
 */

/**
 * Versión de la interfaz (PUENTE_UI). `v1` es la actual y el default; `v2` es el rediseño y solo
 * se activa por decisión explícita. Es un valor cerrado: un typo ("V2", "dos") debe fallar al
 * arrancar, no dejar la interfaz equivocada sin que nadie lo note.
 */
export const VERSIONES_UI = ["v1", "v2"] as const;
export type VersionUi = (typeof VERSIONES_UI)[number];

/** Modo de operación. `demo` es el default: sin PII real, sin IA, banner persistente. */
export const MODOS = ["demo", "piloto", "produccion"] as const;
export type Modo = (typeof MODOS)[number];

const MIN_AUTH_SECRET_DEV = 16;
const MIN_AUTH_SECRET_PROD = 32;
const MIN_CRON_SECRET = 32;
const BYTES_CLAVE_AES_256 = 32;
const SECRET_DEV_POR_DEFECTO = "dev-secret-cambiar-en-produccion";

/** Hosts que no pueden ser la base de datos de un despliegue de producción. */
const HOSTS_LOCALES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"]);

const esHostLocal = (url: string): boolean => {
  try {
    return HOSTS_LOCALES.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false; // la URL inválida ya la reporta su propio campo
  }
};

/**
 * ¿La URL pasa por un pooler de conexiones? En serverless cada lambda abre su propia conexión:
 * sin pooler, unas pocas decenas de invocaciones concurrentes agotan `max_connections` de Postgres
 * y el sitio cae justo cuando hay tráfico. Se reconoce por el host (`-pooler` de Neon, `pooler.`
 * de Supabase) o por `pgbouncer=true`, que es la señal explícita que Prisma también necesita
 * (desactiva los prepared statements, que pgbouncer en modo transacción no soporta).
 */
const esUrlPooled = (url: string): boolean => {
  try {
    const u = new URL(url);
    return /-pooler|pooler\./i.test(u.hostname) || u.searchParams.get("pgbouncer") === "true";
  } catch {
    return false; // la URL inválida ya la reporta su propio campo
  }
};

const BASE64_ESTRICTO = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const BASE64URL_ESTRICTO = /^[A-Za-z0-9_-]+$/;

/** Decodifica una clave base64/base64url; devuelve null si no es base64 bien formado. */
function decodificarClave(valor: string): Buffer | null {
  if (BASE64_ESTRICTO.test(valor)) return Buffer.from(valor, "base64");
  if (BASE64URL_ESTRICTO.test(valor)) return Buffer.from(valor, "base64url");
  return null;
}

/** "true"/"1" → true. Cualquier otra cosa (incluida la ausencia) → false. */
const booleanoDeEnv = z.preprocess((v) => v === "true" || v === "1", z.boolean());

const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // Sin `.default()` a propósito: en producción un modo ausente debe ser ERROR, no un "demo"
    // silencioso (un despliegue real que olvidó la variable se vería sano y no cifraría nada).
    // El default de desarrollo/test se aplica en el `.transform` final.
    PUENTE_MODO: z.enum(MODOS).optional(),

    // Opcional: ausente = v1. El default se aplica en el `.transform` final (igual que PUENTE_MODO).
    PUENTE_UI: z.enum(VERSIONES_UI).optional(),

    DATABASE_URL: z.string().url({ message: "DATABASE_URL debe ser una URL de Postgres válida" }),
    DIRECT_URL: z.string().url({ message: "DIRECT_URL debe ser una URL de Postgres válida" }).optional(),

    AUTH_SECRET: z.string().min(MIN_AUTH_SECRET_DEV, `AUTH_SECRET debe tener al menos ${MIN_AUTH_SECRET_DEV} caracteres`),
    AUTH_URL: z.string().url({ message: "AUTH_URL debe ser una URL absoluta" }).optional(),
    AUTH_TRUST_HOST: booleanoDeEnv,

    CRON_SECRET: z.string().min(MIN_CRON_SECRET, `CRON_SECRET debe tener al menos ${MIN_CRON_SECRET} caracteres`).optional(),

    // JSON {"<kid>":"<clave base64 de 32 bytes>"}. Se valida aquí; el uso es de core/privacy.
    PII_ENC_KEYS: z.string().optional(),
    PII_ENC_ACTIVE_KID: z.string().min(1).optional(),

    ANTHROPIC_API_KEY: z.string().min(1).optional(),
    ANTHROPIC_TRIAGE_MODEL: z.string().default("claude-haiku-4-5-20251001"),
    // Autorización explícita de enviar texto ciudadano a Anthropic (requiere DPA, Ley 1581).
    // Se lee como "true"/"false" crudo para poder exigir que esté DECLARADA en piloto/producción.
    TRIAGE_IA_AUTORIZADA: z.enum(["true", "false"]).optional(),

    // Relay MEDIADO: el canal WhatsApp (externo, toca un número real) está APAGADO por defecto.
    // Encenderlo exige el adaptador real + número CO + DPA firmado (Ley 1581) — ver docs/DEUDA.md.
    RELAY_WHATSAPP_ENABLED: booleanoDeEnv,

    // Solo con PUENTE_MODO=demo: el sitio público recibe solicitudes ficticias (ADR-0010). Apagado por defecto.
    PUENTE_SOLICITUDES_FICTICIAS: booleanoDeEnv,

    DEMO_COORD_PASSWORD: z.string().min(12, "DEMO_COORD_PASSWORD debe tener al menos 12 caracteres").optional(),
  })
  .superRefine((env, ctx) => {
    const falla = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });

    const modo = env.PUENTE_MODO ?? "demo";

    if (env.NODE_ENV === "production") {
      if (env.PUENTE_MODO === undefined) {
        falla("PUENTE_MODO", `PUENTE_MODO es obligatoria en producción (${MODOS.join(" | ")}); no hay default silencioso`);
      }
      if (!esUrlPooled(env.DATABASE_URL) && !esHostLocal(env.DATABASE_URL)) {
        falla(
          "DATABASE_URL",
          "DATABASE_URL debe ser la conexión POOLED en producción (host con \"-pooler\" de Neon o parámetro pgbouncer=true); la directa va en DIRECT_URL",
        );
      }
      if (env.DIRECT_URL && esUrlPooled(env.DIRECT_URL)) {
        falla("DIRECT_URL", "DIRECT_URL debe ser la conexión DIRECTA (sin -pooler ni pgbouncer=true): prisma migrate no funciona tras pgbouncer");
      }
      if (env.AUTH_SECRET.length < MIN_AUTH_SECRET_PROD) {
        falla("AUTH_SECRET", `AUTH_SECRET debe tener al menos ${MIN_AUTH_SECRET_PROD} caracteres en producción`);
      }
      if (env.AUTH_SECRET === SECRET_DEV_POR_DEFECTO) {
        falla("AUTH_SECRET", "AUTH_SECRET no puede ser el valor por defecto de desarrollo en producción");
      }
      if (esHostLocal(env.DATABASE_URL)) {
        falla("DATABASE_URL", "DATABASE_URL no puede apuntar a localhost en producción");
      }
      if (env.DIRECT_URL && esHostLocal(env.DIRECT_URL)) {
        falla("DIRECT_URL", "DIRECT_URL no puede apuntar a localhost en producción");
      }
    }

    // Las claves de cifrado se validan siempre que existan, también en demo: una clave mal
    // formada que "pasa" en demo explotaría al promover a piloto.
    if (env.PII_ENC_KEYS !== undefined) validarClavesPii(env.PII_ENC_KEYS, env.PII_ENC_ACTIVE_KID, falla);

    if (modo !== "demo") {
      const exigidas: Array<[string, unknown]> = [
        ["PII_ENC_KEYS", env.PII_ENC_KEYS],
        ["CRON_SECRET", env.CRON_SECRET],
        ["DIRECT_URL", env.DIRECT_URL],
        ["TRIAGE_IA_AUTORIZADA", env.TRIAGE_IA_AUTORIZADA],
      ];
      for (const [nombre, valor] of exigidas) {
        if (valor === undefined) falla(nombre, `${nombre} es obligatoria cuando PUENTE_MODO=${modo}`);
      }
    }
  })
  .transform((env) => ({ ...env, PUENTE_MODO: env.PUENTE_MODO ?? ("demo" as Modo), PUENTE_UI: env.PUENTE_UI ?? ("v1" as VersionUi), TRIAGE_IA_AUTORIZADA: env.TRIAGE_IA_AUTORIZADA === "true" }));

type Falla = (path: string, message: string) => void;

function validarClavesPii(crudo: string, kidActivo: string | undefined, falla: Falla): void {
  let json: unknown;
  try {
    json = JSON.parse(crudo);
  } catch {
    falla("PII_ENC_KEYS", "PII_ENC_KEYS debe ser JSON válido: {\"<kid>\":\"<clave base64>\"}");
    return;
  }
  if (typeof json !== "object" || json === null || Array.isArray(json) || Object.keys(json).length === 0) {
    falla("PII_ENC_KEYS", "PII_ENC_KEYS debe ser un objeto JSON no vacío de kid → clave");
    return;
  }
  const kids = Object.keys(json);
  for (const [kid, valor] of Object.entries(json)) {
    // El kid viaja dentro del sobre `v1.<kid>.<iv>.<tag>.<ct>`: un punto lo rompería.
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(kid)) {
      falla("PII_ENC_KEYS", "cada kid de PII_ENC_KEYS debe ser alfanumérico (A-Z, 0-9, _ o -), máx. 32");
      continue;
    }
    const bytes = typeof valor === "string" ? decodificarClave(valor) : null;
    if (!bytes || bytes.length !== BYTES_CLAVE_AES_256) {
      falla("PII_ENC_KEYS", `la clave del kid "${kid}" debe ser base64 de exactamente ${BYTES_CLAVE_AES_256} bytes`);
    }
  }
  if (!kidActivo) {
    falla("PII_ENC_ACTIVE_KID", "PII_ENC_ACTIVE_KID es obligatorio cuando se define PII_ENC_KEYS");
  } else if (!kids.includes(kidActivo)) {
    falla("PII_ENC_ACTIVE_KID", "PII_ENC_ACTIVE_KID no corresponde a ningún kid de PII_ENC_KEYS");
  }
}

export type ServerEnv = z.output<typeof serverEnvSchema>;

type EnvCrudo = Record<string, string | undefined>;

/**
 * Normaliza el entorno crudo antes de validar:
 *  - Una variable vacía ("") equivale a ausente: `.env.example` y los paneles de hosting dejan
 *    claves en blanco, y "vacío" nunca es un valor válido para ninguna de ellas.
 *  - En no-producción AUTH_SECRET cae a un default para no bloquear el arranque local. En
 *    producción NO hay default: la ausencia es error.
 */
function normalizar(raw: EnvCrudo): EnvCrudo {
  const limpio: EnvCrudo = {};
  for (const [clave, valor] of Object.entries(raw)) {
    if (valor !== undefined && valor !== "") limpio[clave] = valor;
  }
  if (limpio.AUTH_SECRET === undefined && limpio.NODE_ENV !== "production") {
    limpio.AUTH_SECRET = SECRET_DEV_POR_DEFECTO;
  }
  return limpio;
}

/**
 * Valida un entorno crudo. Pura y sin caché: es la que usan los tests de la matriz de reglas;
 * el código de la app usa `getServerEnv()`. Lanza con TODAS las violaciones juntas.
 */
export function validarEnv(raw: EnvCrudo): ServerEnv {
  const parsed = serverEnvSchema.safeParse(normalizar(raw));
  if (!parsed.success) {
    const detalles = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "(raíz)"}: ${i.message}`).join("\n");
    throw new Error(`Configuración de entorno inválida:\n${detalles}`);
  }
  return parsed.data;
}

let cached: ServerEnv | null = null;

/** Config validada del proceso (cacheada). Lanza (fail-fast) si algo es inválido. */
export function getServerEnv(): ServerEnv {
  if (!cached) cached = validarEnv(process.env);
  return cached;
}

/**
 * Decisión pura de "¿puede el triage usar IA?" para un entorno ya validado.
 * Se exige TODO: clave presente, modo distinto de demo (el demo no manda texto a terceros) y
 * autorización explícita (DPA con Anthropic). Faltar cualquiera degrada a reglas.
 */
export function iaPermitida(env: ServerEnv): boolean {
  return Boolean(env.ANTHROPIC_API_KEY) && env.PUENTE_MODO !== "demo" && env.TRIAGE_IA_AUTORIZADA;
}

/** true → el triage puede usar IA; false → cae al fallback por reglas (ver `iaPermitida`). */
export function tieneClaudeApi(): boolean {
  return iaPermitida(getServerEnv());
}

/** true si el canal WhatsApp del relay está habilitado (requiere adaptador real + DPA). */
export function relayWhatsappHabilitado(): boolean {
  return getServerEnv().RELAY_WHATSAPP_ENABLED;
}
