import Link from "next/link";
import { BOTON, CAMPO } from "./estilos";
import { ESTADOS_FILTRABLES, ETIQUETA_ESTADO, ETIQUETA_PRIORIDAD, NIVELES_PRIORIDAD } from "./etiquetas";
import { hayFiltros, type FiltrosCasos } from "./filtros";

export interface OpcionMunicipio {
  codigo: string;
  nombre: string;
}

/**
 * Filtros de la lista. Es un <form method="get">: cada cambio es una URL (compartible, con
 * "atrás"), no necesita JavaScript y al aplicar vuelve a la página 1. Los campos tienen
 * <label> visible, no solo placeholder.
 */
export function FormularioFiltros({ filtros, municipios }: { filtros: FiltrosCasos; municipios: OpcionMunicipio[] }) {
  return (
    <form method="get" action="/panel" aria-label="Filtrar casos" className="rounded-xl border border-gray-300 bg-gray-50 p-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="f-prioridad" className="text-sm font-medium">
            Prioridad
          </label>
          <select id="f-prioridad" name="prioridad" defaultValue={filtros.prioridad ?? ""} className={CAMPO}>
            <option value="">Todas</option>
            {NIVELES_PRIORIDAD.map((n) => (
              <option key={n} value={n}>
                {ETIQUETA_PRIORIDAD[n]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-municipio" className="text-sm font-medium">
            Municipio
          </label>
          <select id="f-municipio" name="municipio" defaultValue={filtros.municipio ?? ""} className={CAMPO}>
            <option value="">Todos</option>
            {municipios.map((m) => (
              <option key={m.codigo} value={m.codigo}>
                {m.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-estado" className="text-sm font-medium">
            Estado de la necesidad
          </label>
          <select id="f-estado" name="estado" defaultValue={filtros.estado ?? ""} className={CAMPO}>
            <option value="">Todos</option>
            {ESTADOS_FILTRABLES.map((e) => (
              <option key={e} value={e}>
                {ETIQUETA_ESTADO[e]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="mt-3 flex min-h-11 items-center gap-3 text-sm font-medium">
        <input type="checkbox" name="mios" value="1" defaultChecked={filtros.mios} className="h-6 w-6 accent-gray-900" />
        Solo mis reclamos
      </label>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <button type="submit" className={BOTON.primario}>
          Aplicar filtros
        </button>
        {hayFiltros(filtros) && (
          <Link href="/panel" className={BOTON.secundario}>
            Quitar filtros
          </Link>
        )}
      </div>
    </form>
  );
}
