import type { Metadata } from "next";
import { AvisoSinConexion } from "@/components/sos/AvisoSinConexion";
import { LlamarPrimero } from "@/components/sos-atrapado/LlamarPrimero";
import { HerramientasUbicacion } from "@/components/sos-atrapado/HerramientasUbicacion";
import { rutaConPais } from "@/components/sos-atrapado/rutas";
import { RUTAS_ATRAPADO, TITULO_A4 } from "@/components/sos-atrapado/textos";
import { TEXTO_NADA_SE_GUARDA } from "@/components/sos/textos";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";
import { PIE_TARJETA } from "@/content/atrapado/tarjeta-5-lineas";
import { paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";

export const metadata: Metadata = {
  title: "Mi ubicación en letra grande",
  description: "Tu ubicación en letra grande para dictarla a quien te atienda por teléfono.",
  // Paso de una emergencia o contenido aún sin revisar: no es para el buscador (ver RUTAS_PUBLICAS_NO_INDEXABLES).
  robots: { index: false, follow: false },
};

/** A4 (T10.10). Los datos vienen del fragmento de la dirección: nunca llegan al servidor. */
export default async function DictarAtrapadoPage({ searchParams }: { searchParams: Promise<{ pais?: string | string[] }> }) {
  const pais = paisDeParametro((await searchParams).pais);
  const numeros = resolverNumerosEmergencia(pais);
  return (
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{TITULO_A4}</h1>
        <LlamarPrimero numeros={numeros} />
      </div>
      <AvisoSinConexion />
      <HerramientasUbicacion pais={pais} inicial="dictar" />
      <p className="text-base">
        {TEXTO_NADA_SE_GUARDA} {TEXTO_NO_REGISTRADA}
      </p>
      <p className="text-base">
        <a className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2" href={rutaConPais(RUTAS_ATRAPADO.inicio, pais)}>
          Volver
        </a>
      </p>
      <p className="text-base font-semibold">{PIE_TARJETA}</p>
    </main>
  );
}
