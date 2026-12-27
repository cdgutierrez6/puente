import Link from "@/components/shell-v2/EnlaceConPais";
import { AMENAZAS_VISIBLES, NOMBRE_DE_AMENAZA, rutaDeGuia } from "./amenazas-visibles";

/**
 * "¿Qué pasa?": entrada a las guías por amenaza. Enlaces normales, sin JavaScript: debe funcionar
 * con mala señal. Sin rojo: el rojo es solo para emergencia (hay un test de diseño).
 */
export function SelectorAmenaza() {
  return (
    <section aria-labelledby="que-pasa" className="mt-8">
      <h2 id="que-pasa" className="text-xl font-bold">
        ¿Qué está pasando?
      </h2>
      <p className="mt-1 text-sm text-gray-700">
        Elige lo que te afecta para ver su guía. Si todavía no está revisada por un experto, te lo decimos y te
        mostramos dónde consultar a la autoridad.
      </p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {AMENAZAS_VISIBLES.map((id) => (
          <li key={id}>
            <Link
              href={rutaDeGuia(id)}
              className="flex min-h-11 items-center rounded-lg border border-gray-300 px-4 py-2 font-medium hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {NOMBRE_DE_AMENAZA[id]}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
