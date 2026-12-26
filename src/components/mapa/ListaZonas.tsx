import { MuestraMarcador } from "./MarcadorZona";
import { NIVELES, conteosZona, nivelDeZona, ordenarPorCriticidad, type ZonaMapa } from "./zonas";

/**
 * Equivalente accesible del mapa: el lienzo de MapLibre no es navegable con lector de pantalla,
 * así que la MISMA información se ofrece como tabla ordenada por criticidad. Es también la vista
 * útil cuando los tiles no cargan o en conexiones lentas.
 */
export function ListaZonas({ zonas }: { zonas: readonly ZonaMapa[] }) {
  const ordenadas = ordenarPorCriticidad(zonas);
  return (
    <section aria-labelledby="lista-zonas">
      <h2 id="lista-zonas" className="text-lg font-bold">
        Zonas con solicitudes activas
      </h2>
      {/* Región desplazable enfocable: sin tabIndex un usuario de teclado no puede ver columnas ocultas en 320 px. */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Tabla de zonas, desplazable"
        className="mt-3 overflow-x-auto rounded-tarjeta border border-gray-200"
      >
        {/* En celular caben tres columnas; críticas y desactualizadas bajan al nombre de la zona. A 320 px
            solo entran las tres con menos relleno y sin encabezados en mayúsculas (lo fija un E2E). */}
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">
            Zonas ordenadas de la más crítica a la menos crítica, con su total de solicitudes activas.
          </caption>
          <thead className="bg-gray-50 text-xs text-gray-600 sm:uppercase sm:tracking-wide">
            <tr>
              <th scope="col" className="px-1.5 py-2 sm:px-3 font-semibold">Zona</th>
              <th scope="col" className="px-1.5 py-2 sm:px-3 font-semibold">Nivel</th>
              <th scope="col" className="px-1.5 py-2 sm:px-3 text-right font-semibold">Solicitudes</th>
              <th scope="col" className="hidden px-1.5 py-2 sm:px-3 text-right font-semibold sm:table-cell">Críticas</th>
              <th scope="col" className="hidden px-1.5 py-2 sm:px-3 text-right font-semibold sm:table-cell">Desactualizadas</th>
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((z) => {
              const nivel = nivelDeZona(z);
              return (
                <tr key={z.codMpio} className="border-t border-gray-200">
                  <th scope="row" className="px-1.5 py-2 sm:px-3 font-semibold">
                    {z.nombre}
                    {z.criticos + z.desactualizados > 0 && (
                      <span className="block text-xs font-normal text-gray-700 sm:hidden">
                        {conteosZona(z).slice(1).join(", ")}
                      </span>
                    )}
                  </th>
                  <td className="px-1.5 py-2 sm:px-3">
                    <span className="inline-flex items-center gap-1 sm:gap-2">
                      <MuestraMarcador nivel={nivel} />
                      {NIVELES[nivel].etiqueta}
                    </span>
                  </td>
                  <td className="px-1.5 py-2 sm:px-3 text-right tabular-nums">{z.total}</td>
                  <td className="hidden px-1.5 py-2 sm:px-3 text-right tabular-nums sm:table-cell">{z.criticos}</td>
                  <td className="hidden px-1.5 py-2 sm:px-3 text-right tabular-nums sm:table-cell">{z.desactualizados}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
