import { ID_CASO_EJEMPLO, ID_INCIDENTE_DEMO } from "./constantes";

/**
 * ¿Hay un visitante anónimo leyendo este caso con su propio enlace? Es un caso del simulacro sin datos
 * reales con seguimiento propio, y no el de ejemplo sembrado (cuyo enlace es público y conocido).
 */
export function esCasoDeVisitante(caso: { id: string; incidenteId: string; seguimientoTokenHash: string | null }): boolean {
  return caso.incidenteId === ID_INCIDENTE_DEMO && caso.seguimientoTokenHash !== null && caso.id !== ID_CASO_EJEMPLO;
}
