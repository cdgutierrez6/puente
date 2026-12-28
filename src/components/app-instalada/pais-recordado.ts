/**
 * El país que la persona ELIGIÓ guardar en este teléfono, para que la pantalla sin conexión y el modo
 * voz no tengan que adivinarlo. Se escribe SOLO cuando ella usa el selector (en /en-tu-celular o en la
 * pantalla sin conexión), nunca al navegar: varias pantallas de ayuda prometen no guardar nada.
 * Es solo el código del país; no es ubicación ni dato personal.
 */
import { paisDeParametro } from "@/content/emergencia";

/** La pantalla sin conexión (script en línea) lee y escribe esta misma clave. */
export const CLAVE_PAIS = "puente_pais_sin_conexion";

export function leerPaisRecordado(): string | null {
  try {
    const valor = window.localStorage.getItem(CLAVE_PAIS);
    return valor ? paisDeParametro(valor) : null;
  } catch {
    return null; // almacenamiento bloqueado
  }
}

/** `null` borra la elección. Devuelve false si el teléfono no dejó guardar (no se finge éxito). */
export function guardarPaisRecordado(codigo: string | null): boolean {
  try {
    if (codigo) window.localStorage.setItem(CLAVE_PAIS, codigo);
    else window.localStorage.removeItem(CLAVE_PAIS);
    window.dispatchEvent(new Event("storage")); // `storage` solo avisa solo a las OTRAS pestañas
    return true;
  } catch {
    return false;
  }
}

/** El país de la dirección manda sobre el guardado; sin ninguno, null (quien llama decide cómo rotularlo). Pura. */
export function paisConocido(paisUrl: string | null, recordado: string | null): string | null {
  return paisUrl ? paisDeParametro(paisUrl) : recordado;
}
