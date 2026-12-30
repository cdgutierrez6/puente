import type { Metadata } from "next";
import { AplicarPaisRecordado } from "@/components/app-instalada/AplicarPaisRecordado";
import { BloqueAppDelSitio } from "@/components/app-instalada/BloqueAppDelSitio";
import { SelectorPaisSinConexion } from "@/components/app-instalada/SelectorPaisSinConexion";
import { VozDelTelefono } from "@/components/app-instalada/VozDelTelefono";
import { TITULO_APP, TITULO_PAIS } from "@/components/app-instalada/textos";
import { AjustesVoz } from "@/components/app-instalada/voz/AjustesVoz";
import { LlamarPrimero } from "@/components/sos-atrapado/LlamarPrimero";
import { paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";
import { etiquetaDeLugar } from "@/content/emergencia/nombre-pais";

export const metadata: Metadata = {
  title: TITULO_APP,
  description: "Instalar Puente, elegir el país de la pantalla sin conexión y activar el modo voz.",
  robots: { index: false, follow: false },
};

/** Ajustes de la app instalada. La llamada va primero, como en toda pantalla de ayuda. */
export default async function EnTuCelularPage({ searchParams }: { searchParams: Promise<{ pais?: string | string[] }> }) {
  const pais = paisDeParametro((await searchParams).pais);
  return (
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 space-y-8 px-4 py-6 sm:px-6">
      <AplicarPaisRecordado />
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">{TITULO_APP}</h1>
        <p className="text-base font-semibold">Números {etiquetaDeLugar(pais)}:</p>
        <LlamarPrimero numeros={resolverNumerosEmergencia(pais)} />
      </div>

      <BloqueAppDelSitio conAjustes={false} />

      <section aria-labelledby="titulo-pais" className="space-y-3">
        <h2 id="titulo-pais" className="text-xl font-bold">
          {TITULO_PAIS}
        </h2>
        <SelectorPaisSinConexion />
      </section>

      <AjustesVoz />

      <VozDelTelefono />
    </main>
  );
}
