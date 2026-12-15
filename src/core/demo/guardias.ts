/**
 * Guardas del seed demo. Puras (reciben el entorno) para probarlas sin tocar `process.env`.
 *
 * Los mensajes nombran la variable y la regla, NUNCA su valor: la contraseña no debe aparecer en
 * logs de CI ni de Vercel.
 */

type EntornoSeed = Record<string, string | undefined>;

/** Mismo mínimo que valida `src/lib/env.ts` para DEMO_COORD_PASSWORD. */
export const LONGITUD_MINIMA_PASSWORD_DEMO = 12;

export class SeedDemoBloqueadoError extends Error {
  constructor(motivo: string) {
    super(`Seed demo bloqueado: ${motivo}`);
    this.name = "SeedDemoBloqueadoError";
  }
}

/**
 * Verifica que sea seguro sembrar el demo y devuelve la contraseña del coordinador de ejemplo.
 *
 * Reglas (todas fail-closed):
 *  1. En producción solo con SEED_DEMO=1 explícito (el valor exacto "1": "true" o "yes" no valen).
 *  2. Nunca en un despliegue piloto/producción: sembraría casos ficticios entre casos reales.
 *  3. DEMO_COORD_PASSWORD obligatoria y de 12+ caracteres: no hay valor por defecto en el repo.
 */
export function exigirEntornoSeedDemo(env: EntornoSeed): string {
  if (env.NODE_ENV === "production" && env.SEED_DEMO !== "1") {
    throw new SeedDemoBloqueadoError("NODE_ENV=production exige SEED_DEMO=1 explícito.");
  }
  if (env.PUENTE_MODO === "piloto" || env.PUENTE_MODO === "produccion") {
    throw new SeedDemoBloqueadoError(`PUENTE_MODO=${env.PUENTE_MODO}: el demo solo se siembra con PUENTE_MODO=demo.`);
  }
  const password = env.DEMO_COORD_PASSWORD;
  if (!password) {
    throw new SeedDemoBloqueadoError("falta DEMO_COORD_PASSWORD (no existe valor por defecto en el repo).");
  }
  if (password.length < LONGITUD_MINIMA_PASSWORD_DEMO) {
    throw new SeedDemoBloqueadoError(`DEMO_COORD_PASSWORD debe tener al menos ${LONGITUD_MINIMA_PASSWORD_DEMO} caracteres.`);
  }
  return password;
}
