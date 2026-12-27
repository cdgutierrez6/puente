import Link from "@/components/shell-v2/EnlaceConPais";
import { GUION_90_SEGUNDOS } from "@/core/demo/guion-90s";

/**
 * Guion de 90 s: la misma historia que el recorrido guiado, pero legible de corrido y con la
 * duración de cada tramo. Es contenido estático (sin estado ni cliente): se entiende aunque el
 * JavaScript tarde o falle, que es justo la situación de quien llega con mala conexión.
 */
export function GuionNoventaSegundos() {
  return (
    <section aria-labelledby="guion-90-titulo" className="mt-10">
      <h2 id="guion-90-titulo" className="text-xl font-bold tracking-tight sm:text-2xl">
        Si solo tienes 90 segundos
      </h2>
      <ol className="mt-4 space-y-4">
        {GUION_90_SEGUNDOS.map((tramo) => (
          <li key={tramo.clave} className="rounded-tarjeta border border-gray-200 bg-white p-4">
            <p className="text-sm font-semibold text-marca">
              {tramo.desdeS} a {tramo.hastaS} segundos
            </p>
            <h3 className="mt-1 text-lg font-bold">{tramo.titulo}</h3>
            <p className="mt-1 max-w-prose text-gray-800">{tramo.texto}</p>
            {tramo.href && tramo.etiquetaEnlace && (
              <Link href={tramo.href} className="mt-2 inline-flex min-h-11 items-center font-semibold text-marca underline">
                {tramo.etiquetaEnlace}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
