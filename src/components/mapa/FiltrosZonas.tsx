import { NIVELES, ORDEN_NIVELES, SIN_FILTRO, type FiltroZonas } from "./zonas";

interface Props {
  filtro: FiltroZonas;
  onCambiar: (filtro: FiltroZonas) => void;
  visibles: number;
  total: number;
}

const BOTON = "min-h-11 rounded-full border-2 px-4 text-sm font-semibold";
const ACTIVO = "border-gray-900 bg-gray-900 text-white";
const INACTIVO = "border-gray-400 bg-white text-gray-900";

/**
 * Filtros del mapa y la lista: nivel de urgencia y municipio. Controlado, sin estado propio.
 *
 * Van en un desplegable cerrado para que el mapa (o la primera fila) quede en la primera pantalla.
 * El recuento y el aviso de «sin coincidencias» quedan FUERA: se ven aunque se cierre con un filtro
 * puesto. Devuelve un fragmento: comparte fila con el conmutador Mapa | Lista del contenedor.
 */
export function FiltrosZonas({ filtro, onCambiar, visibles, total }: Props) {
  const opciones = [null, ...ORDEN_NIVELES];
  const filtrado = visibles !== total;
  return (
    <>
      <details className="open:w-full">
        <summary className="inline-flex min-h-12 cursor-pointer items-center rounded-[12px] border-2 border-gray-400 bg-white px-4 text-base font-semibold text-gray-900">
          Filtrar zonas
        </summary>
        <section aria-label="Filtrar zonas" className="mt-3 space-y-3">
          <div role="group" aria-label="Nivel de urgencia" className="flex flex-wrap gap-2">
            {opciones.map((nivel) => {
              const activo = filtro.nivel === nivel;
              return (
                <button
                  key={nivel ?? "todas"}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => onCambiar({ ...filtro, nivel })}
                  className={`${BOTON} ${activo ? ACTIVO : INACTIVO}`}
                >
                  {nivel === null ? "Todas" : NIVELES[nivel].etiqueta}
                </button>
              );
            })}
          </div>
          <label className="block text-sm font-semibold">
            Buscar municipio
            <input
              type="search"
              value={filtro.texto}
              onChange={(e) => onCambiar({ ...filtro, texto: e.target.value })}
              className="mt-1 block min-h-11 w-full max-w-sm rounded-lg border-2 border-gray-400 bg-white px-3 text-base font-normal"
            />
          </label>
          <p className="text-xs text-gray-700">
            No se filtra por tipo de necesidad: separar así las cifras podría identificar a alguien.
          </p>
        </section>
      </details>
      <p role="status" className={filtrado ? "w-full text-sm text-gray-700" : "sr-only"}>
        {filtrado ? `${visibles} de ${total} zonas` : `${total} zonas`}
      </p>
      {visibles === 0 && (
        <p className="w-full text-sm">
          Ninguna zona publicada coincide. Eso no significa que allí no haya necesidades.{" "}
          <button type="button" onClick={() => onCambiar(SIN_FILTRO)} className="min-h-11 font-semibold underline">
            Quitar filtros
          </button>
        </p>
      )}
    </>
  );
}
