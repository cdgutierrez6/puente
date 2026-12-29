import { CopiarEnlace } from "./CopiarEnlace";

/**
 * Hasta que exista WhatsApp (F7) Puente NO avisa a la persona de nada: decirlo evita que espere
 * una notificación que no llegará. Quitar este aviso solo cuando haya un canal de aviso real.
 */
export function AvisoSinNotificaciones({ ficticio = false }: { ficticio?: boolean }) {
  return (
    <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
      <p>
        {ficticio
          ? "Es el enlace de una prueba. Para ver los mensajes nuevos, vuelve a abrirlo."
          : "No enviamos notificaciones: vuelve a abrir este enlace para ver si hay novedades. Guárdalo en un lugar seguro y no lo compartas."}
      </p>
      <CopiarEnlace />
    </div>
  );
}
