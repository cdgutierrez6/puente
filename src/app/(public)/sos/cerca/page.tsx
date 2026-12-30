import type { Metadata } from "next";
import { BloqueAppDelSitio } from "@/components/app-instalada/BloqueAppDelSitio";
import { LineaEmergencia } from "@/components/sos";
import {
  TEXTO_NADA_SE_GUARDA,
  TEXTO_NO_REEMPLAZA,
  TEXTO_SIN_AVISOS,
  TEXTO_SIN_RESPUESTA_ASEGURADA,
} from "@/components/sos/textos";
import { FlujoCerca } from "@/components/sos-cerca/FlujoCerca";
import { TEXTO_APOYO_NO_PRINCIPAL, TITULO_CERCA } from "@/components/sos-cerca/textos";
import { paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";
import { resolverConsejos } from "@/content/guias/resolver";

export const metadata: Metadata = {
  title: "Hay alguien atrapado cerca",
  description: "Qué hacer si ves a alguien atrapado, o si un familiar lo está y tú estás lejos: llama primero.",
  // Paso de una emergencia o contenido aún sin revisar: no es para el buscador (ver RUTAS_PUBLICAS_NO_INDEXABLES).
  robots: { index: false, follow: false },
};

/**
 * /sos/cerca (T10.12). Igual que /sos: solo páginas y llamadas. NO crea casos, NO escribe en la
 * base de datos y NO hace peticiones; por eso es idéntica en modo demo y en producción.
 *
 * Los consejos pasan SIEMPRE por `resolverConsejos` (estado + fuente + firma). Hoy el registro de
 * consejos aún no incluye los de "ayudar-a-atrapado" ni están firmados: la pantalla lo dice con
 * "llama y pregunta" en vez de rellenar con texto sin respaldo. Ahora solo hay consejos de sismo,
 * así que la amenaza es fija; cuando existan de otras amenazas esta página debe recibirla.
 *
 * El país sale del EVENTO (`?pais=`), nunca del idioma del navegador; sin dato, Colombia.
 */
export default async function SosCercaPage({ searchParams }: { searchParams: Promise<{ pais?: string | string[] }> }) {
  const pais = paisDeParametro((await searchParams).pais);
  const numeros = resolverNumerosEmergencia(pais);
  const numero =
    numeros.estado === "sin-certeza" ? numeros.respaldoGlobal.join(" o ") : numeros.registro.numeroPrincipal;
  const resultado = resolverConsejos("SISMO", "ayudar-a-atrapado", {
    pais,
    idioma: "es",
    hoy: new Date().toISOString().slice(0, 10),
  });

  return (
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 space-y-8 px-4 py-8 sm:px-6">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{TITULO_CERCA}</h1>
        {/* La llamada va ANTES de cualquier texto o pregunta: es lo primero que se puede tocar. */}
        <LineaEmergencia numeros={numeros} />
        <p className="text-base">
          <strong>{TEXTO_NO_REEMPLAZA}</strong> {TEXTO_SIN_RESPUESTA_ASEGURADA} {TEXTO_SIN_AVISOS}
        </p>
      </div>

      <FlujoCerca numero={numero} consejos={resultado.estado === "publicada" ? resultado.consejos : []} />

      <BloqueAppDelSitio />

      <div className="space-y-2">
        <p className="text-base">{TEXTO_APOYO_NO_PRINCIPAL}</p>
        <p className="text-base">{TEXTO_NADA_SE_GUARDA}</p>
        {/* Siempre: aquí nunca se crea un caso, ni en Colombia ni fuera de ella. */}
        <p className="text-base">{TEXTO_NO_REGISTRADA}</p>
      </div>
    </main>
  );
}
