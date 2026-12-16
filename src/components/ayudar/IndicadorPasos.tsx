import { TITULOS_PASO, TOTAL_PASOS, type PasoRegistro } from "./registro-formulario";

/**
 * Progreso del registro. Dice "Paso X de 3" en texto (no solo color) y marca el paso actual con
 * aria-current="step" para lectores de pantalla. Los pasos ya completados se marcan con un ✓
 * además del color: el estado no depende de distinguir tonos.
 */
export function IndicadorPasos({ actual }: { actual: PasoRegistro }) {
  const pasos = [1, 2, 3] as const;
  return (
    <nav aria-label="Progreso del registro">
      <p className="text-sm font-semibold text-gray-700">
        Paso {actual} de {TOTAL_PASOS}: {TITULOS_PASO[actual]}
      </p>
      <ol className="mt-2 grid grid-cols-3 gap-2">
        {pasos.map((p) => {
          const hecho = p < actual;
          const esActual = p === actual;
          return (
            <li
              key={p}
              aria-current={esActual ? "step" : undefined}
              className={`rounded-control border px-2 py-2 text-center text-xs font-medium sm:text-sm ${
                esActual
                  ? "border-gray-900 bg-gray-900 text-white"
                  : hecho
                    ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                    : "border-gray-300 bg-white text-gray-600"
              }`}
            >
              <span aria-hidden="true">{hecho ? "✓ " : `${p}. `}</span>
              {TITULOS_PASO[p]}
              {hecho && <span className="sr-only"> (completado)</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
