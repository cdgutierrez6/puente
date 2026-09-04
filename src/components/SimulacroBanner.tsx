import { getIncidenteActivo } from "@/core/incidentes/activo";

/**
 * Aviso de SIMULACRO. Si el incidente activo es un ejercicio/DEMO, lo rotula para NO presentar
 * una respuesta ficticia como emergencia real (do-no-harm). No renderiza nada si es real.
 *
 * FAIL-SAFE: si la DB falla o tarda, devuelve null en vez de lanzar — un aviso de seguridad
 * JAMÁS debe derribar el contenido de vida (líneas 123, /recursos) que vive en la misma página.
 */
export async function SimulacroBanner() {
  let incidente = null;
  try {
    incidente = await getIncidenteActivo();
  } catch (err) {
    // DB caída/lenta: no bloqueamos el resto de la página (líneas 123, /recursos).
    console.warn("[SimulacroBanner] no se pudo leer el incidente:", err instanceof Error ? err.message : "");
    return null;
  }
  if (!incidente?.esSimulacro) return null;

  return (
    <div className="bg-amber-400 px-4 py-2 text-center text-sm font-medium text-amber-950">
      ⚠️ SIMULACRO / DEMOSTRACIÓN — «{incidente.nombre}». Los casos y el mapa son datos de prueba,
      no una emergencia real.
    </div>
  );
}
