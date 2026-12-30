import type { RespuestaRapida } from "./textos";

/** `error` es el texto que mandó el servidor para mostrar (tope alcanzado, frase no admitida…). */
export type ResultadoEnvio = { ok: true } | { ok: false; error?: string };

/**
 * Envía una respuesta rápida por el MISMO endpoint del relay que usa el cuadro de texto
 * (`POST /api/seguimiento/[token]`, con `sesionId`): no hay contrato nuevo ni camino paralelo, así
 * que el consentimiento y los filtros del servidor aplican igual. `fetchImpl` se inyecta para probarla.
 *
 * Nunca lanza: cualquier fallo (red o respuesta no 2xx) vuelve como `{ ok: false }` para que la
 * pantalla diga qué pasó en vez de quedarse muda.
 */
export async function enviarRespuestaRapida(
  endpoint: string,
  sesionId: string,
  respuesta: Pick<RespuestaRapida, "cuerpo">,
  fetchImpl: typeof fetch = fetch,
): Promise<ResultadoEnvio> {
  try {
    const r = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cuerpo: respuesta.cuerpo, sesionId }),
    });
    if (r.ok) return { ok: true };
    const datos: unknown = await r.json().catch(() => null);
    const error = (datos as { error?: unknown } | null)?.error;
    return typeof error === "string" ? { ok: false, error } : { ok: false };
  } catch {
    return { ok: false };
  }
}
