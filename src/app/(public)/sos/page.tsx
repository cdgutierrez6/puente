import type { Metadata } from "next";
import { CompartirUbicacion, LineaEmergencia } from "@/components/sos";
import { AvisoSinConexion } from "@/components/sos/AvisoSinConexion";
import { EnlaceCambiarPais } from "@/components/sos/EnlaceCambiarPais";
import {
  ANCLA_FUERA_DE_COLOMBIA,
  ENLACE_OTRA_NECESIDAD,
  TEXTO_ELEGIR_PAIS,
  TEXTO_FUERA_DE_COLOMBIA,
  TEXTO_NADA_SE_GUARDA,
  TEXTO_NO_REEMPLAZA,
  TEXTO_OTRA_NECESIDAD,
  TEXTO_SIN_AVISOS,
  TEXTO_SIN_RESPUESTA_ASEGURADA,
  TITULO_SOS,
} from "@/components/sos/textos";
import { EntradasAtrapado } from "@/components/sos-atrapado/EntradasAtrapado";
import { OPCIONES_PAIS, PAIS_ATENDIDO } from "@/components/solicitar-v2/respuestas";
import { Boton } from "@/components/ui";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";
import { ELEGIR_PAIS_PARAM } from "@/content/emergencia/cambiar-pais";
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
    <main id="contenido" className="mx-auto w-full max-w-xl flex-1 lg:max-w-3xl space-y-8 px-4 py-8 sm:px-6">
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
          {respaldo.estado === "sin-certeza" && (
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
          {/* Enlaces y no un <select>: cambian de país sin JavaScript y, sin señal, se retienen como los demás. */}
          <nav aria-label={TEXTO_ELEGIR_PAIS}>
            <p className="font-semibold">{TEXTO_ELEGIR_PAIS}</p>
            <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
              {OPCIONES_PAIS.map((o) => (
                <li key={o.codigo}>
                  <a
                    className="inline-flex min-h-11 items-center underline underline-offset-2"
                    aria-current={o.codigo === pais ? "true" : undefined}
                    href={o.codigo === PAIS_ATENDIDO ? "/sos" : `/sos?pais=${o.codigo}`}
                  >
                    {o.nombre}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </details>
    </main>
  );
}
