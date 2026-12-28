import type { Metadata } from "next";
import { LineaEmergencia } from "@/components/sos";
import {
  BLOQUES_BUSCAR_PERSONA,
  INTRO_BUSCAR_PERSONA,
  REL_ENLACE_EXTERNO,
  TEXTO_NADA_SE_GUARDA_BUSCAR,
  TEXTO_PELIGRO_PRIMERO,
  TEXTO_SIN_PROMESAS,
  TEXTO_SOLO_COLOMBIA_BUSCAR,
  TITULO_BUSCAR_PERSONA,
  type EnlaceBusqueda,
} from "@/content/buscar-persona";
import { paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";

export const metadata: Metadata = {
  title: TITULO_BUSCAR_PERSONA,
  description: "Enlaces a la Cruz Roja y a Medicina Legal para buscar a una persona. Puente no guarda datos de personas.",
  // Paso de una emergencia o contenido aún sin revisar: no es para el buscador (ver RUTAS_PUBLICAS_NO_INDEXABLES).
  robots: { index: false, follow: false },
};

/**
 * Página de solo lectura: sin formularios, sin base de datos, sin peticiones y sin reconocimiento
 * facial. Un test lo vigila. Todo el texto sale de src/content/buscar-persona.ts.
 *
 * El número de emergencias es el del país de `?pais=` (Colombia si no viene), con la misma regla
 * que /sos y el shell (`paisDeParametro`): la barra de arriba y el botón no pueden contradecirse.
 */
export default async function BuscarPersonaPage({ searchParams }: { searchParams: Promise<{ pais?: string | string[] }> }) {
  const pais = paisDeParametro((await searchParams).pais);
  const numeros = resolverNumerosEmergencia(pais);
  return (
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{TITULO_BUSCAR_PERSONA}</h1>
        <p className="text-base">{TEXTO_PELIGRO_PRIMERO}</p>
        <LineaEmergencia numeros={numeros} />
        {pais !== "CO" && (
          <p data-aviso-lista-colombia className="rounded-lg border-2 border-gray-900 p-3 text-base font-semibold">
            {TEXTO_SOLO_COLOMBIA_BUSCAR}
          </p>
        )}
        <p className="text-base">{INTRO_BUSCAR_PERSONA}</p>
        <p className="text-base">{TEXTO_SIN_PROMESAS}</p>
      </div>

      {BLOQUES_BUSCAR_PERSONA.map((bloque) => (
        <section key={bloque.id} aria-labelledby={`titulo-${bloque.id}`} className="space-y-3">
          <h2 id={`titulo-${bloque.id}`} className="text-xl font-bold">
            {bloque.titulo}
          </h2>
          <p className="text-base">{bloque.introduccion}</p>
          {bloque.advertencia && <p className="text-base font-bold">{bloque.advertencia}</p>}
          {bloque.enlaces.length > 0 && (
            <ul className="space-y-4">
              {bloque.enlaces.map((e) => (
                <ItemEnlace key={e.id} enlace={e} />
              ))}
            </ul>
          )}
        </section>
      ))}

      <p className="text-base">{TEXTO_NADA_SE_GUARDA_BUSCAR}</p>
    </main>
  );
}

function ItemEnlace({ enlace }: { enlace: EnlaceBusqueda }) {
  return (
    <li className="space-y-1">
      {enlace.href ? (
        <a href={enlace.href} target="_blank" rel={REL_ENLACE_EXTERNO} className="inline-flex min-h-11 items-center text-base font-bold underline">
          {enlace.nombre} (se abre en otra pestaña)
        </a>
      ) : (
        <p className="text-base font-bold">{enlace.nombre}</p>
      )}
      <p className="text-base">{enlace.descripcion}</p>
      <p className="text-sm">
        Dato consultado en {enlace.consultado}. Por comprobar: {enlace.porVerificar}
      </p>
    </li>
  );
}
