import { ID_INCIDENTE_DEMO } from "./constantes";
import { IDS_CASOS_SEMBRADOS } from "./datos";

/**
 * ¿Lo creó un visitante anónimo? Es un caso del simulacro sin datos reales que no sembró el seed.
 * No depende del enlace de seguimiento: el caso reportado por otra persona no lo tiene, y aun así
 * su hilo lo leen quienes entran después al panel de ejemplo.
 */
export function esCasoDeVisitante(caso: { id: string; incidenteId: string }): boolean {
  return caso.incidenteId === ID_INCIDENTE_DEMO && !IDS_CASOS_SEMBRADOS.has(caso.id);
}
