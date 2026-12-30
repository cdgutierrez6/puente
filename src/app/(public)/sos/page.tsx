import type { Metadata } from "next";
import { AplicarPaisRecordado } from "@/components/app-instalada/AplicarPaisRecordado";
import { BloqueAppDelSitio } from "@/components/app-instalada/BloqueAppDelSitio";
import { CompartirUbicacion, LineaEmergencia } from "@/components/sos";
import { AvisoSinConexion } from "@/components/sos/AvisoSinConexion";
import { EnlaceCambiarPais } from "@/components/sos/EnlaceCambiarPais";
import {
  ANCLA_FUERA_DE_COLOMBIA,
  ENLACE_OTRA_NECESIDAD,
  TEXTO_FUERA_DE_COLOMBIA,
  TEXTO_NADA_SE_GUARDA,
  TEXTO_NO_REEMPLAZA,
  TEXTO_OTRA_NECESIDAD,
  TEXTO_SIN_AVISOS,
  TEXTO_SIN_RESPUESTA_ASEGURADA,
  TITULO_SOS,
} from "@/components/sos/textos";
import { EntradasAtrapado } from "@/components/sos-atrapado/EntradasAtrapado";
import { ListaPaises } from "@/components/sos/ListaPaises";
import { Boton } from "@/components/ui";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";
import { ELEGIR_PAIS_PARAM } from "@/content/emergencia/cambiar-pais";
import { etiquetaDeLugar } from "@/content/emergencia/nombre-pais";
import { numeroPrincipalParaMostrar, paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";

export const metadata: Metadata = {
  title: "Si estás en peligro, llama primero",
  description: "Llama a la línea de emergencias y, si quieres, comparte tu ubicación con alguien de confianza.",
};

/**
 * /sos nivel 0 (T5.2). Solo páginas y llamadas: NO crea casos, NO escribe en la base de datos y
 * NO hace peticiones. Por eso es igual en modo demo y en producción, y no entra al mapa ni a
 * los exportes (no hay nada que exportar). Un test vigila estas tres promesas.
 *
 * El país sale de la ubicación del EVENTO (`?pais=`), nunca del idioma del navegador. Sin dato:
 * Colombia, único país donde opera Puente.
 */
export default async function SosPage({
  searchParams,
}: {
  searchParams: Promise<{ pais?: string | string[]; elegir?: string | string[] }>;
}) {
  const consulta = await searchParams;
  const pais = paisDeParametro(consulta.pais);
  const numeros = resolverNumerosEmergencia(pais);
  const numeroParaCompartir = numeroPrincipalParaMostrar(numeros);
  const respaldo = resolverNumerosEmergencia(null);

  return (
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 lg:max-w-3xl space-y-8 px-4 py-8 sm:px-6 bajo:py-2">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">{TITULO_SOS}</h1>
        {/* La llamada va ANTES de cualquier texto explicativo: es lo primero que se puede tocar. */}
        <LineaEmergencia numeros={numeros} />
        {pais === "CO" && (
          <p>
            <EnlaceCambiarPais />
          </p>
        )}
        <AvisoSinConexion />
        <p className="text-base">
          <strong>{TEXTO_NO_REEMPLAZA}</strong> {TEXTO_SIN_RESPUESTA_ASEGURADA} {TEXTO_SIN_AVISOS}
        </p>
      </div>

      <CompartirUbicacion numeroEmergencia={numeroParaCompartir} />

      <p className="text-base">{TEXTO_NADA_SE_GUARDA}</p>

      {/* T10.10: entradas del modo atrapado. Van DESPUÉS de la llamada: no mueven el primer foco. */}
      <EntradasAtrapado pais={pais} />

      <BloqueAppDelSitio />
      <AplicarPaisRecordado soloAlAbrirApp />

      <section aria-labelledby="titulo-otra-necesidad" className="space-y-3">
        <h2 id="titulo-otra-necesidad" className="text-xl font-bold">
          Si no es una emergencia
        </h2>
        <p className="text-base">{TEXTO_OTRA_NECESIDAD}</p>
        <Boton href={pais === "CO" ? ENLACE_OTRA_NECESIDAD.href : `${ENLACE_OTRA_NECESIDAD.href}?pais=${pais}`} variante="primario" tamano="grande" anchoCompleto>
          {ENLACE_OTRA_NECESIDAD.texto}
        </Boton>
      </section>

      {/* Quien llega a cambiar de país (desde /, /mapa…) la encuentra abierta en cualquier navegador. */}
      <details className="text-base" open={consulta.elegir === ELEGIR_PAIS_PARAM}>
        <summary className="min-h-11 cursor-pointer font-semibold">Estoy fuera de Colombia</summary>
        <div className="mt-2 space-y-2">
          <p id={ANCLA_FUERA_DE_COLOMBIA} className="scroll-mt-16">
            {TEXTO_FUERA_DE_COLOMBIA}
          </p>
          <p>{TEXTO_NO_REGISTRADA}</p>
          {pais !== "CO" && numeros.estado !== "sin-certeza" ? (
            <p>El número {etiquetaDeLugar(pais)} está arriba, al comienzo de esta página.</p>
          ) : respaldo.estado === "sin-certeza" && (
            <>
              <p>{respaldo.aviso}</p>
              <ul className="space-y-1">
                {respaldo.respaldoGlobal.map((n) => (
                  <li key={n}>
                    <a className="inline-flex min-h-11 items-center underline underline-offset-2" href={`tel:${n}`}>
                      Llamar al {n}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          <ListaPaises ruta="/sos" pais={pais} />
        </div>
      </details>
    </main>
  );
}
