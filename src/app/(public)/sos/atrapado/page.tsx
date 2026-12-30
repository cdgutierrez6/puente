import type { Metadata } from "next";
import { AplicarPaisRecordado } from "@/components/app-instalada/AplicarPaisRecordado";
import { BloqueAppDelSitio } from "@/components/app-instalada/BloqueAppDelSitio";
import { AvisoSinConexion } from "@/components/sos/AvisoSinConexion";
import { ListaPaises } from "@/components/sos/ListaPaises";
import { HazEstoAhora } from "@/components/sos-atrapado/HazEstoAhora";
import { HerramientasUbicacion } from "@/components/sos-atrapado/HerramientasUbicacion";
import { LlamarPrimero } from "@/components/sos-atrapado/LlamarPrimero";
import { prepararGuiaAtrapado } from "@/components/sos-atrapado/guia-atrapado";
import {
  AYUDA_LLAMAR,
  RUTAS_ATRAPADO,
  TEXTO_APOYO_NO_PRINCIPAL,
  TEXTO_SIN_RED,
  TEXTOS_AVISO_HONESTO,
  TITULO_A1,
  TITULO_AVISO_HONESTO,
} from "@/components/sos-atrapado/textos";
import { TEXTO_NADA_SE_GUARDA, textoCambiarPais } from "@/components/sos/textos";
import { PIE_TARJETA } from "@/content/atrapado/tarjeta-5-lineas";
import { paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";

export const metadata: Metadata = {
  title: "Estoy atrapado/a: llama primero",
  description: "Qué hacer si estás atrapado/a o encerrado/a, y cómo mandar tu ubicación por mensaje de texto.",
  // Paso de una emergencia o contenido aún sin revisar: no es para el buscador (ver RUTAS_PUBLICAS_NO_INDEXABLES).
  robots: { index: false, follow: false },
};

/**
 * A1 (T10.10). Solo páginas y mensajes del teléfono: NO crea casos, NO escribe en la base de datos,
 * NO hace peticiones y NO guarda nada. La llamada y la tarjeta mínima son HTML puro: se ven aunque
 * el JavaScript tarde o falle. Elegir "¿dónde estás?" necesita JavaScript pero no red.
 */
export default async function AtrapadoPage({ searchParams }: { searchParams: Promise<{ pais?: string | string[] }> }) {
  const pais = paisDeParametro((await searchParams).pais);
  const numeros = resolverNumerosEmergencia(pais);
  const hoy = new Date().toISOString().slice(0, 10);
  const guia = prepararGuiaAtrapado({ pais, idioma: "es", hoy }, numeros);

  return (
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 space-y-8 px-4 py-4 sm:px-6 sm:py-8">
      {/* Compacto en móvil a propósito: con los avisos de arriba, las tres acciones tienen que caber en
          la primera pantalla de un teléfono de 320 x 568. Por eso el texto de ayuda de la llamada va
          DESPUÉS de las acciones (sigue en la página, solo más abajo) y el título es más bajo. */}
      <div className="space-y-3 sm:space-y-4">
        <h1 className="text-2xl font-bold sm:text-3xl">{TITULO_A1}</h1>
        {/* La llamada va ANTES de todo lo demás: es lo primero que se puede enfocar y tocar. */}
        <LlamarPrimero numeros={numeros} />
        <AvisoSinConexion />
        <HerramientasUbicacion pais={pais} />
        <p className="text-base">{AYUDA_LLAMAR}</p>
        <details className="text-base">
          <summary className="min-h-11 cursor-pointer font-semibold">{textoCambiarPais(pais)}</summary>
          <ListaPaises ruta={RUTAS_ATRAPADO.inicio} pais={pais} />
        </details>
        {/* A3 "Ayudar a que me encuentren" (T10.11): se añade aquí cuando exista su ruta y su bandera. */}
      </div>

      <HazEstoAhora guia={guia} />

      <section aria-labelledby="titulo-honesto" className="space-y-2">
        <h2 id="titulo-honesto" className="text-xl font-bold">
          {TITULO_AVISO_HONESTO}
        </h2>
        <p className="text-base">
          <strong>{TEXTOS_AVISO_HONESTO[0]}</strong> {TEXTOS_AVISO_HONESTO.slice(1).join(" ")}
        </p>
        <p className="text-base">{TEXTO_APOYO_NO_PRINCIPAL}</p>
        <p className="text-base">{TEXTO_SIN_RED}</p>
        <p className="text-base">{TEXTO_NADA_SE_GUARDA}</p>
      </section>

      <BloqueAppDelSitio />

      <p className="text-base font-semibold">{PIE_TARJETA}</p>
      <AplicarPaisRecordado soloAlAbrirApp />
    </main>
  );
}
