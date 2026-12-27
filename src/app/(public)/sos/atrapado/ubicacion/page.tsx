import type { Metadata } from "next";
import { AvisoSinConexion } from "@/components/sos/AvisoSinConexion";
import { HerramientasUbicacion } from "@/components/sos-atrapado/HerramientasUbicacion";
import { LlamarPrimero } from "@/components/sos-atrapado/LlamarPrimero";
import { rutaConPais } from "@/components/sos-atrapado/rutas";
import { RUTAS_ATRAPADO, TEXTO_SIN_RED, TITULO_A2 } from "@/components/sos-atrapado/textos";
import { TEXTO_NADA_SE_GUARDA } from "@/components/sos/textos";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";
import { PIE_TARJETA } from "@/content/atrapado/tarjeta-5-lineas";
import { paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";

export const metadata: Metadata = {
  title: "Enviar mi ubicación por mensaje",
  description: "Busca tu ubicación y arma un mensaje de texto para una persona de confianza.",
  // Paso de una emergencia o contenido aún sin revisar: no es para el buscador (ver RUTAS_PUBLICAS_NO_INDEXABLES).
  robots: { index: false, follow: false },
};

/** A2 (T10.10). La ubicación se calcula en el teléfono y solo sale si la persona toca "enviar". */
export default async function UbicacionAtrapadoPage({ searchParams }: { searchParams: Promise<{ pais?: string | string[] }> }) {
  const pais = paisDeParametro((await searchParams).pais);
  const numeros = resolverNumerosEmergencia(pais);
  return (
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{TITULO_A2}</h1>
        <LlamarPrimero numeros={numeros} />
      </div>
      <AvisoSinConexion />
      <HerramientasUbicacion pais={pais} inicial="enviar" />
      <p className="text-base">
        {TEXTO_NADA_SE_GUARDA} {TEXTO_NO_REGISTRADA} {TEXTO_SIN_RED}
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
