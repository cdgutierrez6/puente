import type { HiloVictima } from "@/core/relay/contract";
import { RelayComposer } from "@/components/RelayComposer";
import { LineaEstado } from "@/components/seguimiento/LineaEstado";
import { HoraRelativa } from "@/components/seguimiento/HoraRelativa";
import { ActualizarSeguimiento } from "@/components/seguimiento/ActualizarSeguimiento";
import { AvisoSinNotificaciones } from "@/components/seguimiento/AvisoSinNotificaciones";
import { LineaEmergenciaDelLugar } from "@/components/sos/LineaEmergenciaDelLugar";
import { AvisoCasoFicticio, AvisoConversacionDePrueba, PrioridadDelCaso } from "@/components/seguimiento/AvisosCasoFicticio";
import { AVISO_CAJA_DE_PRUEBA } from "@/core/demo/respuestas-ficticias";
import { AVISO_EJEMPLO_SOLO_LECTURA } from "@/core/demo/caso-ejemplo";
import { RespuestasRapidas } from "./RespuestasRapidas";
import { resumenEstado } from "./resumenEstado";
import { TEXTO_SEGUIMIENTO } from "./textos";

interface Props {
  token: string;
  caso: { prioridadNivel: string; estadoVerificacion: string };
  hilos: readonly HiloVictima[];
  /** Reloj del servidor, para que "hace 5 min" coincida al hidratar. */
  ahoraIso: string;
  /** Caso de ejemplo público: las respuestas se prueban en el navegador y no se envían. */
  soloPrueba?: boolean;
  /** Instalación sin datos reales (PUENTE_MODO=demo). */
  sinDatosReales?: boolean;
}

/**
 * Seguimiento v2 (persona afectada). Mismos datos y mismo endpoint que v1; añade el resumen de
 * estado, las respuestas rápidas por botones y el número de emergencia a la vista.
 * Aquí NO hay patrocinio ni donaciones ni promesas de tiempo (invariantes del proyecto).
 */
export function SeguimientoV2({ token, caso, hilos, ahoraIso, soloPrueba = false, sinDatosReales = false }: Props) {
  const entradaEstado = { estadoVerificacion: caso.estadoVerificacion, cantidadHilos: hilos.length, ficticio: sinDatosReales };
  return (
    <main id="contenido" className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">{TEXTO_SEGUIMIENTO.titulo}</h1>
      {sinDatosReales && <AvisoCasoFicticio />}
      <p className="mt-1 text-base">
        <PrioridadDelCaso {...caso} ficticio={sinDatosReales} />
      </p>

      <LineaEstado {...entradaEstado} />
      <p className="mt-3 text-base">
        <strong>Ahora:</strong> {resumenEstado(entradaEstado)}
        {sinDatosReales ? "" : ` ${TEXTO_SEGUIMIENTO.sinTiempos}`}
      </p>

      <AvisoSinNotificaciones ficticio={sinDatosReales} />
      <div className="mt-4">
        <ActualizarSeguimiento />
      </div>

      <section aria-labelledby="conversaciones" className="mt-6 space-y-6">
        <h2 id="conversaciones" className="text-lg font-bold">
          {sinDatosReales ? (
            TEXTO_SEGUIMIENTO.conversacionFicticia
          ) : (
            <>
              {TEXTO_SEGUIMIENTO.conversacion}{" "}
              <span className="text-base font-normal">{TEXTO_SEGUIMIENTO.conversacionDetalle}</span>
            </>
          )}
        </h2>
        {hilos.length === 0 && (
          <div className="rounded-xl border border-dashed p-5 text-base text-gray-700">
            {sinDatosReales ? TEXTO_SEGUIMIENTO.hilosVacioFicticio : TEXTO_SEGUIMIENTO.hilosVacio}
          </div>
        )}
        {hilos.map((h) => (
          <div key={h.sesionId} className="rounded-xl border p-4">
            <h3 className="text-base font-bold">
              {h.organizacion ?? "Un equipo de ayuda"}
              {h.estado !== "ABIERTA" ? " · conversación cerrada" : ""}
            </h3>
            {sinDatosReales && <AvisoConversacionDePrueba />}
            <ul className="mt-3 space-y-2">
              {h.mensajes.map((m) => {
                const mio = m.emisor === "VICTIMA";
                return (
                  <li key={m.id} className={`flex ${mio ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-base ${mio ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-900"}`}>
                      <p className="whitespace-pre-wrap break-words">{m.cuerpo}</p>
                      <p className={`mt-1 text-sm ${mio ? "text-gray-300" : "text-gray-700"}`}>
                        {mio ? "Tú" : m.emisor === "ORG" ? (h.organizacion ?? "El equipo") : "Sistema"}
                        {" · "}
                        <HoraRelativa fechaIso={m.creadoEn.toISOString()} ahoraIso={ahoraIso} />
                      </p>
                    </div>
                  </li>
                );
              })}
              {h.mensajes.length === 0 && <li className="text-sm text-gray-700">{TEXTO_SEGUIMIENTO.sinMensajes}</li>}
            </ul>
            {h.estado === "ABIERTA" && (
              <>
                {soloPrueba && <p className="mt-3 text-sm text-gray-700">{AVISO_EJEMPLO_SOLO_LECTURA}</p>}
                <RespuestasRapidas endpoint={`/api/seguimiento/${token}`} sesionId={h.sesionId} soloPrueba={soloPrueba} ficticio={sinDatosReales} soloFijas={h.soloRespuestasDePrueba} />
                {!h.soloRespuestasDePrueba && (
                  <RelayComposer endpoint={`/api/seguimiento/${token}`} sesionId={h.sesionId} soloPrueba={soloPrueba} />
                )}
                {h.cajaDePrueba && (
                  <RelayComposer endpoint={`/api/seguimiento/${token}`} sesionId={h.sesionId} soloPrueba aviso={AVISO_CAJA_DE_PRUEBA} />
                )}
              </>
            )}
          </div>
        ))}
      </section>

      <section aria-labelledby="peligro-ahora" className="mt-8 space-y-3">
        <h2 id="peligro-ahora" className="text-base font-bold">
          {TEXTO_SEGUIMIENTO.peligroAhora}
        </h2>
        <LineaEmergenciaDelLugar />
        <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700">{TEXTO_SEGUIMIENTO.nuncaDinero}</p>
      </section>
    </main>
  );
}
