/**
 * La guía de tsunami solo aplica en la costa del Pacífico. El servidor no sabe dónde estás: lo
 * preguntamos con un formulario GET (funciona sin JavaScript). Los códigos son DANE de DEPARTAMENTO
 * y son los mismos que usan los consejos de tsunami (`consejos/CO/tsunami.ts`, REGIONES_PACIFICO).
 * DECISIÓN PENDIENTE: exportar esa constante y leerla de allí (hoy está duplicada, con un test que
 * la compara con los consejos cuando existan).
 */
export const DEPARTAMENTOS_PACIFICO: ReadonlyArray<{ codigo: string; nombre: string }> = [
  { codigo: "52", nombre: "Nariño" },
  { codigo: "19", nombre: "Cauca" },
  { codigo: "76", nombre: "Valle del Cauca" },
  { codigo: "27", nombre: "Chocó" },
];

/** Devuelve el código si es uno de los departamentos de la lista; cualquier otra cosa, undefined. */
export function regionValida(valor: string | undefined): string | undefined {
  return DEPARTAMENTOS_PACIFICO.some((d) => d.codigo === valor) ? valor : undefined;
}

export function SelectorRegionTsunami({ regionActual }: { regionActual?: string }) {
  return (
    <form method="get" className="mt-4 rounded-lg border border-gray-300 p-4">
      <label htmlFor="region" className="block font-semibold">
        ¿En qué departamento estás?
      </label>
      <p className="mt-1 text-sm text-gray-700">
        Esta guía aplica solo en la costa del Pacífico colombiano. Si estás en otro lugar, no te corresponde.
      </p>
      <select
        id="region"
        name="region"
        defaultValue={regionActual ?? ""}
        className="mt-2 min-h-11 w-full rounded border border-gray-400 bg-white px-3 text-base text-gray-900 sm:w-auto"
      >
        <option value="">Elige un departamento</option>
        {DEPARTAMENTOS_PACIFICO.map((d) => (
          <option key={d.codigo} value={d.codigo}>
            {d.nombre}
          </option>
        ))}
      </select>
      <button type="submit" className="ml-0 mt-2 min-h-11 rounded bg-gray-900 px-4 font-semibold text-white sm:ml-2">
        Ver la guía
      </button>
    </form>
  );
}
