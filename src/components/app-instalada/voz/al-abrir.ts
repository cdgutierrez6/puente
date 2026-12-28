/**
 * Escucha al abrir la app instalada, SOLO si el modo voz está activado y el permiso ya concedido, y una
 * sola vez por sesión: cambiar de país o recargar no vuelve a abrir el micrófono por su cuenta.
 */
import { RUTAS_ATRAPADO } from "@/components/sos-atrapado/textos";
import { escuchar, leerVozActiva } from "./controlador";

export const CLAVE_VOZ_ABIERTA = "puente_voz_escucho_al_abrir";

/**
 * /sos/cerca promete "Nada se guarda ni sale de tu teléfono", y el reconocimiento de voz puede enviar el
 * audio al proveedor del navegador: ahí no hay panel de voz ni escucha al abrir.
 */
export const vozPermitidaEn = (ruta: string): boolean => ruta !== RUTAS_ATRAPADO.cerca;

export async function escucharAlAbrir(instalada: boolean): Promise<void> {
  if (!instalada || !leerVozActiva()) return;
  try {
    const permiso = await navigator.permissions.query({ name: "microphone" as PermissionName });
    // Se mira y se marca DESPUÉS de esperar, sin await en medio: dos llamadas no escuchan dos veces.
    if (permiso.state !== "granted" || window.sessionStorage.getItem(CLAVE_VOZ_ABIERTA)) return;
    window.sessionStorage.setItem(CLAVE_VOZ_ABIERTA, "1");
    escuchar();
  } catch {
    // No se puede consultar el permiso o recordar que ya escuchó: queda el botón "Hablar".
  }
}
