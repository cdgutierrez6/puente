import { getServerEnv, type Modo } from "./env";

export type { Modo } from "./env";

/**
 * Modo de operación del despliegue (PUENTE_MODO). Todo comportamiento "demo" debe colgar de
 * aquí y no de un flag en BD: la variable de entorno se verifica al arrancar (fail-fast) y no
 * falla abierta si la BD cae.
 */
export function modoActual(): Modo {
  return getServerEnv().PUENTE_MODO;
}

/** true en demo: datos de ejemplo, sin PII real, sin IA, banner persistente. */
export function esModoDemo(): boolean {
  return modoActual() === "demo";
}

/**
 * ¿Se reciben solicitudes FICTICIAS desde el sitio público? (ADR-0010). Apagado salvo decisión explícita
 * (PUENTE_SOLICITUDES_FICTICIAS=1): desplegar no abre la escritura anónima. Además solo sin datos reales
 * y solo si el reinicio diario, que borra lo que dejan los visitantes, puede correr: necesita CRON_SECRET
 * (lo autoriza) y DEMO_COORD_PASSWORD (vuelve a sembrar). Si falta algo, no se crea nada.
 */
export function recibeSolicitudesDeEjemplo(): boolean {
  const env = getServerEnv();
  return (
    env.PUENTE_MODO === "demo" &&
    env.PUENTE_SOLICITUDES_FICTICIAS === true &&
    Boolean(env.CRON_SECRET && env.DEMO_COORD_PASSWORD)
  );
}

/** true en piloto y producción: el sistema puede recibir datos de personas reales. */
export function recibeDatosReales(): boolean {
  return !esModoDemo();
}
