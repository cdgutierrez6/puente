import { z } from "zod";

/**
 * Validación de configuración FAIL-FAST (REGLA de arquitectura #4).
 * El proceso no debe arrancar con secrets/config inválidos. Se valida una sola vez
 * al importar este módulo en el servidor.
 *
 * ANTHROPIC_API_KEY es OPCIONAL a propósito: si falta, el triage degrada al
 * fallback determinista por reglas (core/triage) — nunca se cae el intake.
 */
const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url({ message: "DATABASE_URL debe ser una URL de Postgres válida" }),
  AUTH_SECRET: z
    .string()
    .min(16, "AUTH_SECRET debe tener al menos 16 caracteres")
    // en desarrollo permitimos un valor por defecto para no bloquear el arranque local
    .default(process.env.NODE_ENV === "production" ? "" : "dev-secret-cambiar-en-produccion"),
  // Una env var vacía ("") equivale a ausente → cae al fallback por reglas.
  ANTHROPIC_API_KEY: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional()),
  ANTHROPIC_TRIAGE_MODEL: z.string().default("claude-haiku-4-5-20251001"),
  // Relay MEDIADO: el canal WhatsApp (externo, toca un número real) está APAGADO por defecto.
  // Encenderlo exige el adaptador real + número CO + DPA firmado (Ley 1581) — ver docs/DEUDA.md.
  RELAY_WHATSAPP_ENABLED: z.preprocess((v) => v === "true" || v === "1", z.boolean()),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;

/**
 * Devuelve la config validada. Lanza (fail-fast) si algo obligatorio falta o es inválido.
 * En producción, un AUTH_SECRET vacío es error duro.
 */
export function getServerEnv(): ServerEnv {
  if (cached) return cached;

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const detalles = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "(raíz)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Configuración de entorno inválida:\n${detalles}`);
  }

  if (parsed.data.NODE_ENV === "production" && !parsed.data.AUTH_SECRET) {
    throw new Error("AUTH_SECRET es obligatorio en producción y está vacío.");
  }

  cached = parsed.data;
  return cached;
}

/** true si hay clave de Anthropic → el triage puede usar IA; si no, cae a reglas. */
export function tieneClaudeApi(): boolean {
  return Boolean(getServerEnv().ANTHROPIC_API_KEY);
}

/** true si el canal WhatsApp del relay está habilitado (requiere adaptador real + DPA). */
export function relayWhatsappHabilitado(): boolean {
  return getServerEnv().RELAY_WHATSAPP_ENABLED;
}
