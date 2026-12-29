import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { CASO_FICTICIO, CONVERSACION_DE_PRUEBA, MENSAJES_FIJOS_SE_GUARDAN, MENSAJES_SE_GUARDAN } from "@/content/aviso-proyecto";
import { descripcionPrioridad, prioridadCalculada } from "@/content/glosario";

/**
 * Piezas del seguimiento SIN DATOS REALES, compartidas por v1 y v2: quien abre su enlace no puede
 * quedarse creyendo que alguien va a responder. No son plegables ni desaparecen al haber un hilo.
 */
export function AvisoCasoFicticio() {
  return (
    <div role="note" className="my-3 rounded-lg border-2 border-amber-500 bg-amber-50 p-3 text-base text-amber-950">
      <p className="font-bold">
        Emergencia real: llama primero al <EnlaceEmergenciaDelLugar className="underline" />.
      </p>
      <p className="mt-1">{CASO_FICTICIO}</p>
    </div>
  );
}

export function AvisoConversacionDePrueba({ soloFijas = false }: { soloFijas?: boolean }) {
  return (
    <div role="note" className="mt-2 rounded-lg border border-amber-500 bg-amber-50 p-3 text-sm text-amber-950">
      <p className="font-semibold">{CONVERSACION_DE_PRUEBA}</p>
      <p className="mt-1">{soloFijas ? MENSAJES_FIJOS_SE_GUARDAN : MENSAJES_SE_GUARDAN}</p>
    </div>
  );
}

export function PrioridadDelCaso({
  prioridadNivel,
  estadoVerificacion,
  ficticio,
}: {
  prioridadNivel: string;
  estadoVerificacion: string;
  ficticio: boolean;
}) {
  const verificado = estadoVerificacion === "VERIFICADO";
  if (ficticio) {
    return (
      <>
        Prioridad calculada por las reglas: <strong>{prioridadCalculada(prioridadNivel)}</strong>.
        {verificado ? " Marcado como verificado en el panel de ejemplo." : ""}
      </>
    );
  }
  return (
    <>
      Prioridad: <strong>{descripcionPrioridad(prioridadNivel)}</strong>
      {verificado ? " Verificado por un coordinador." : ""}
    </>
  );
}
