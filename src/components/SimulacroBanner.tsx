import { unstable_cache } from "next/cache";
import { AvisoPlegable } from "@/components/AvisoPlegable";
import { getIncidenteActivo } from "@/core/incidentes/activo";

/**
 * Lectura del incidente activo con TTL de 60 s: es la ÚNICA capa de BD de las páginas públicas.
 * Cacheada, una ráfaga de visitas hace una consulta por minuto en vez de una por página. Un
 * fallo de BD NO se cachea (unstable_cache no guarda excepciones), así que se reintenta solo.
 */
const TTL_INCIDENTE_ACTIVO_S = 60;
const incidenteActivoCacheado = unstable_cache(() => getIncidenteActivo(), ["incidente-activo"], {
  revalidate: TTL_INCIDENTE_ACTIVO_S,
});

/**
 * SEGUNDA capa del aviso de demostración: refleja el estado del incidente ACTUAL en BD. Si es un
 * ejercicio/SIMULACRO lo rotula para NO presentar una respuesta ficticia como emergencia real
 * (do-no-harm). No renderiza nada si es real. La primera capa es DemoBanner (por entorno).
 *
 * FAIL-SAFE: si la DB falla o tarda, devuelve null en vez de lanzar — un aviso de seguridad
 * JAMÁS debe derribar el contenido de vida (líneas 123, /recursos) que vive en la misma página.
 *
 * `plegable` (shell v2): en celular se reduce a una fila con "Ver detalles" para no gastar la
 * pantalla; el texto completo sigue en el documento. Por defecto (v1) no cambia nada.
 */
export async function SimulacroBanner({ plegable = false }: { plegable?: boolean } = {}) {
  let incidente = null;
  try {
    incidente = await incidenteActivoCacheado();
  } catch (err) {
    // DB caída/lenta: no bloqueamos el resto de la página (líneas 123, /recursos).
    console.warn("[SimulacroBanner] no se pudo leer el incidente:", err instanceof Error ? err.message : "");
    return null;
  }
  if (!incidente?.esSimulacro) return null;

  const texto = (
    <>
      SIMULACRO / DEMOSTRACIÓN — «{incidente.nombre}». Los casos y el mapa son datos de prueba,
      no una emergencia real.
    </>
  );

  return (
    <div
      role="status"
      className={`bg-amber-400 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-center text-xs leading-snug font-medium text-sobre-calido sm:text-sm bajo:py-0.5 bajo:text-xs bajo:leading-tight ${plegable ? "py-1.5 max-[480px]:py-0" : "py-1.5"}`}
    >
      {plegable ? (
        <AvisoPlegable resumen={<span className="font-semibold">SIMULACRO / DEMOSTRACIÓN</span>}>{texto}</AvisoPlegable>
      ) : (
        texto
      )}
    </div>
  );
}
