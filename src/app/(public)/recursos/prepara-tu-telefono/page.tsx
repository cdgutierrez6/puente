import type { Metadata } from "next";
import { LineaEmergencia } from "@/components/sos";
import { ListaPrevia, TarjetaAtrapado, construirTarjeta, INTRO_PREPARA, TEXTO_EMERGENCIA_PRIMERO, TITULO_PREPARA } from "@/components/prepara";
import { resolverNumerosEmergencia } from "@/content/emergencia";

export const metadata: Metadata = {
  title: `${TITULO_PREPARA} · Puente`,
  description: "Guarda hoy una tarjeta de cinco líneas en tu teléfono, por si un día estás atrapado y no puedes abrir esta página.",
  // Paso de una emergencia o contenido aún sin revisar: no es para el buscador (ver RUTAS_PUBLICAS_NO_INDEXABLES).
  robots: { index: false, follow: false },
};

/**
 * Página estática: sin formularios, sin peticiones y sin guardar nada de la persona. El número de
 * emergencia va primero; no hay patrocinio ni promesas. La tarjeta sale de `construirTarjeta`.
 */
export default function PreparaTuTelefonoPage() {
  const numeros = resolverNumerosEmergencia("CO");
  const tarjeta = construirTarjeta();
  return (
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{TITULO_PREPARA}</h1>
        <p className="text-base">{TEXTO_EMERGENCIA_PRIMERO}</p>
        <LineaEmergencia numeros={numeros} />
        <p className="text-base">{INTRO_PREPARA}</p>
      </div>
      <ListaPrevia />
      <TarjetaAtrapado tarjeta={tarjeta} />
    </main>
  );
}
