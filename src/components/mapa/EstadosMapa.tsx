import { Skeleton, EstadoCargando } from "@/components/Skeleton";
import { UMBRAL_K_ANONIMATO } from "./zonas";

/** Altura del lienzo en dvh (no vh): en móvil la barra del navegador no debe cortar el mapa. */
export const ALTO_LIENZO = "h-[65dvh] min-h-72 max-h-[44rem]";

export function CargandoZonas() {
  return (
    <EstadoCargando etiqueta="Cargando el mapa">
      <Skeleton className={`${ALTO_LIENZO} w-full rounded-tarjeta`} />
      <Skeleton className="mt-4 h-24 w-full rounded-tarjeta" />
    </EstadoCargando>
  );
}

/** Estado vacío explícito: el piso de k-anonimato se explica, no se baja ni se oculta. */
export function SinZonas() {
  return (
    <section
      aria-labelledby="sin-zonas"
      className="rounded-tarjeta border border-dashed border-gray-300 bg-gray-50 p-6 text-center"
    >
      <h2 id="sin-zonas" className="text-lg font-bold">
        Aún no hay zonas para mostrar
      </h2>
      <p className="mx-auto mt-2 max-w-prose text-sm text-gray-700">
        Por privacidad, el mapa público solo muestra zonas con al menos {UMBRAL_K_ANONIMATO} solicitudes activas.
        Hoy ninguna zona llega a ese mínimo, o todavía no se ha abierto ningún evento. Si la necesidad es
        urgente, llama al 123 en Colombia.
      </p>
    </section>
  );
}

export function ErrorZonas({ onReintentar }: { onReintentar: () => void }) {
  return (
    <section role="alert" className="rounded-tarjeta border border-red-300 bg-red-50 p-6 text-center">
      <h2 className="text-lg font-bold text-red-900">No pudimos cargar el mapa</h2>
      <p className="mx-auto mt-2 max-w-prose text-sm text-red-900">
        Puede ser tu conexión o un problema temporal nuestro. No se perdió ningún dato. Si es una emergencia,
        llama al 123 en Colombia.
      </p>
      <button
        type="button"
        onClick={onReintentar}
        className="mt-4 min-h-11 rounded-control bg-marca px-5 py-2 text-sm font-semibold text-white hover:bg-marca-oscuro"
      >
        Reintentar
      </button>
    </section>
  );
}

/** Aviso (no bloqueante) cuando fallan los tiles: la lista sigue siendo la fuente completa. */
export function AvisoTilesFallidos() {
  return (
    <p role="status" className="mb-3 rounded-control border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      No se pudo cargar el fondo del mapa. Las zonas siguen disponibles en la lista de abajo.
    </p>
  );
}
