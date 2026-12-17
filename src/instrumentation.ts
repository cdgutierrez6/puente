/**
 * Hook de arranque de Next. Valida la configuración UNA vez al levantar el servidor Node: un
 * entorno inválido tumba el arranque con un mensaje legible (qué variable y qué regla, nunca el
 * valor) en vez de fallar en la primera petición de un ciudadano.
 *
 * Solo runtime "nodejs": el runtime edge (proxy) no tiene el entorno completo ni lo necesita, y
 * `env.ts` usa `node:`-APIs (Buffer).
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getServerEnv } = await import("./lib/env");
  getServerEnv();
}
