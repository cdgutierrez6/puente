import { leerZonas, type ZonaMapa } from "./zonas";

/** Error de red o de estado HTTP al pedir las zonas (el mensaje no se muestra al ciudadano). */
export class ErrorCargaMapa extends Error {
  constructor(
    mensaje: string,
    readonly estado?: number,
  ) {
    super(mensaje);
    this.name = "ErrorCargaMapa";
  }
}

/**
 * Pide las zonas agregadas. `fetchImpl` es inyectable para probar sin red.
 * Un AbortError se propaga tal cual: quien llama lo ignora (el componente se desmontó).
 */
export async function cargarZonas(
  signal: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<ZonaMapa[]> {
  let respuesta: Response;
  try {
    respuesta = await fetchImpl("/api/mapa", { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ErrorCargaMapa("No hubo conexión con el servidor");
  }
  if (!respuesta.ok) throw new ErrorCargaMapa(`HTTP ${respuesta.status}`, respuesta.status);
  try {
    return leerZonas(await respuesta.json());
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw err instanceof Error ? err : new ErrorCargaMapa("Respuesta ilegible");
  }
}
