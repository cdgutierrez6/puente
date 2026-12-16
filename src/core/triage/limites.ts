/**
 * Presupuesto TOTAL de una clasificación con IA. Durante una emergencia es mejor caer a reglas a
 * los 8 s que dejar a una persona esperando. Vive aparte para que `ia.ts` (cancela la petición
 * HTTP) y el orquestador (tope duro por si el SDK no respeta la señal) usen EL MISMO valor.
 */
export const TIMEOUT_IA_MS = 8000;
