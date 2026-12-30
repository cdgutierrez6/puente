import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { servicioRelay } from "@/lib/relay";
import { casoPorSeguimiento } from "@/core/relay/seguimiento";
import { RelayComposer } from "@/components/RelayComposer";
import { consumirLimite } from "@/lib/ratelimit";
import { hashToken } from "@/lib/token";
import { ipDe } from "@/lib/ip";
import { AVISO_CAJA_DE_PRUEBA } from "@/core/demo/respuestas-ficticias";
import { AVISO_EJEMPLO_SOLO_LECTURA, resolverEnlaceSeguimiento } from "@/core/demo/caso-ejemplo";
import { LineaEstado } from "@/components/seguimiento/LineaEstado";
import { HoraRelativa } from "@/components/seguimiento/HoraRelativa";
import { ActualizarSeguimiento } from "@/components/seguimiento/ActualizarSeguimiento";
import { AvisoSinNotificaciones } from "@/components/seguimiento/AvisoSinNotificaciones";
import { AvisoCasoFicticio, AvisoConversacionDePrueba, PrioridadDelCaso } from "@/components/seguimiento/AvisosCasoFicticio";
import { RespuestasRapidas } from "@/components/seguimiento-v2/RespuestasRapidas";
import { SeguimientoV2 } from "@/components/seguimiento-v2";
import { esUiV2 } from "@/lib/ui-version";
import { TEXTO_SEGUIMIENTO } from "@/components/seguimiento-v2/textos";
import { esModoDemo } from "@/lib/modo";

export const dynamic = "force-dynamic";

// No indexar y no filtrar el token por Referer al navegar a enlaces externos.
export const metadata: Metadata = {
  title: "Seguimiento de tu caso · Puente",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Vista de la víctima: estado de su caso + hilos de relay con las organizaciones que la atienden. */
export default async function SeguimientoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  // Rate-limit por token (no por IP → no castiga a víctimas que comparten wifi en un albergue).
  // Falla CERRADO (si el limitador no responde tampoco se consulta el caso).
  // Excepción: el alias de solo lectura lo abre cualquiera, así que su cupo es además por IP.
  const { tokenDelCaso, soloLectura } = resolverEnlaceSeguimiento(token);
  const porVisitante = soloLectura ? `:${ipDe({ headers: await headers() })}` : "";
  const limite = await consumirLimite({
    clave: `relay-view:${hashToken(token)}${porVisitante}`,
    maximo: 120,
    ventanaMs: 60_000,
    alFallar: "cerrar",
    ambito: "seguimiento-vista",
  });
  if (!limite.permitido) {
    // NO decir "enlace inválido" (no revela existencia/estado del caso ni desanima a la víctima).
    // Una página de servidor no puede fijar 429/Retry-After; el mensaje distingue las dos causas.
    return (
      <main id="contenido" className="mx-auto max-w-md px-5 py-12">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-900">
          <h1 className="text-xl font-bold">
            {limite.indisponible ? "No pudimos abrir tu seguimiento ahora" : "Estás recargando muy rápido"}
          </h1>
          <p className="mt-2 text-sm">
            Espera un momento y vuelve a abrir tu enlace. Tu caso sigue guardado. Si el peligro es ahora,
            llama al{" "}
            <EnlaceEmergenciaDelLugar className="font-semibold underline" />
            .
          </p>
        </div>
      </main>
    );
  }
  const caso = await casoPorSeguimiento(tokenDelCaso);

  if (!caso) {
    return (
      <main id="contenido" className="mx-auto max-w-md px-5 py-12">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-900">
          <h1 className="text-xl font-bold">Enlace inválido o vencido</h1>
          <p className="mt-2 text-sm">
            Este enlace de seguimiento no es válido. Si necesitas ayuda urgente, llama al{" "}
            <EnlaceEmergenciaDelLugar className="font-semibold underline" />
            .
          </p>
        </div>
      </main>
    );
  }

  const hilos = await servicioRelay.listarHilosVictima({ casoId: caso.id, soloSembrados: soloLectura });
  // Reloj del servidor: HoraRelativa lo usa para su primer render y así coincide al hidratar.
  const ahoraIso = new Date().toISOString();

  const ficticio = esModoDemo();

  // v2 (PUENTE_UI): misma carga de datos y mismo límite de uso; solo cambia la pantalla.
  if (esUiV2()) return <SeguimientoV2 token={token} caso={caso} hilos={hilos} ahoraIso={ahoraIso} soloPrueba={soloLectura} sinDatosReales={ficticio} />;

  return (
    <main id="contenido" className="mx-auto max-w-md px-5 py-8">
      <h1 className="text-2xl font-bold">Seguimiento de tu caso</h1>
      {ficticio && <AvisoCasoFicticio />}
      <p className="mt-1 text-sm text-gray-600">
        <PrioridadDelCaso {...caso} ficticio={ficticio} />
      </p>

      <LineaEstado estadoVerificacion={caso.estadoVerificacion} cantidadHilos={hilos.length} ficticio={ficticio} />
      <AvisoSinNotificaciones ficticio={ficticio} />
      <div className="mt-4">
        <ActualizarSeguimiento />
      </div>

      <section className="mt-6 space-y-6">
        {hilos.length === 0 && (
          <div className="rounded-xl border border-dashed p-5 text-sm text-gray-600">
            {ficticio
              ? TEXTO_SEGUIMIENTO.hilosVacioFicticio
              : "Todavía ninguna organización ha abierto una conversación contigo. Cuando alguien tome tu caso, podrás hablar con ellos aquí — sin compartir tu número de teléfono."}
          </div>
        )}

        {hilos.map((h) => (
          <div key={h.sesionId} className="rounded-xl border p-4">
            <h2 className="text-sm font-bold">
              {h.organizacion ?? "Un equipo de ayuda"}
              {h.estado !== "ABIERTA" ? " · conversación cerrada" : ""}
            </h2>
            {ficticio && <AvisoConversacionDePrueba />}
            <ul className="mt-3 space-y-2">
              {h.mensajes.map((m) => {
                const mio = m.emisor === "VICTIMA";
                return (
                  <li key={m.id} className={`flex ${mio ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                        mio ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-900"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.cuerpo}</p>
                      <p className={`mt-1 text-xs ${mio ? "text-gray-300" : "text-gray-600"}`}>
                        {mio ? "Tú" : m.emisor === "ORG" ? h.organizacion ?? "El equipo" : "Sistema"}
                        {" · "}
                        <HoraRelativa fechaIso={m.creadoEn.toISOString()} ahoraIso={ahoraIso} />
                      </p>
                    </div>
                  </li>
                );
              })}
              {h.mensajes.length === 0 && (
                <li className="text-xs text-gray-500">Sin mensajes todavía.</li>
              )}
            </ul>
            {h.estado === "ABIERTA" && (
              <>
                {soloLectura && <p className="mt-3 text-sm text-gray-700">{AVISO_EJEMPLO_SOLO_LECTURA}</p>}
                {h.soloRespuestasDePrueba && (
                  <RespuestasRapidas endpoint={`/api/seguimiento/${token}`} sesionId={h.sesionId} soloPrueba={soloLectura} ficticio soloFijas />
                )}
                {!h.soloRespuestasDePrueba && (
                  <RelayComposer endpoint={`/api/seguimiento/${token}`} sesionId={h.sesionId} soloPrueba={soloLectura} />
                )}
                {h.cajaDePrueba && (
                  <RelayComposer endpoint={`/api/seguimiento/${token}`} sesionId={h.sesionId} soloPrueba aviso={AVISO_CAJA_DE_PRUEBA} />
                )}
              </>
            )}
          </div>
        ))}
      </section>

      <p className="mt-8 rounded-lg bg-gray-50 p-3 text-xs text-gray-500">
        Puente nunca te pedirá dinero ni datos de pago. Si el peligro es AHORA, llama al{" "}
        <EnlaceEmergenciaDelLugar className="underline" />
        .
      </p>
    </main>
  );
}
