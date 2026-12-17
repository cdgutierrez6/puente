import type { RespuestaRapida } from "./textos";

export type ResultadoEnvio = { ok: true } | { ok: false };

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
  respuesta: RespuestaRapida,
  fetchImpl: typeof fetch = fetch,
): Promise<ResultadoEnvio> {
  try {
    const r = await fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cuerpo: respuesta.cuerpo, sesionId }),
    });
    return r.ok ? { ok: true } : { ok: false };
  } catch {
    return { ok: false };
  }
}
