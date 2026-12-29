/**
 * Guardas del seed demo. Puras (reciben el entorno) para probarlas sin tocar `process.env`.
 *
 * Los mensajes nombran la variable y la regla, NUNCA su valor: la contraseña no debe aparecer en
 * logs de CI ni de Vercel.
 */

import { problemasDeTexto, type ProblemaDemo } from "../intake/demo";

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
    throw new SeedDemoBloqueadoError(`PUENTE_MODO=${env.PUENTE_MODO}: el seed de ejemplo solo corre con PUENTE_MODO=demo.`);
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

// ── Guardas de ESCRITURA pública en modo demo ────────────────────────────────
//
// El demo es público y su base no está cifrada ni tiene DPA: ninguna ruta de escritura abierta al
// visitante puede guardar datos reales. Hay dos clases de ruta y cada una tiene su guarda:
//  · texto libre (solicitudes, mensajes del relay) → se valida con el MISMO detector que el intake
//    (`problemasDeTexto`, fuente única de las heurísticas de teléfono/cédula/correo/dirección);
//  · registro con identidad (organizaciones: correo + contraseña son PII por definición) → no hay
//    versión "limpia" de ese formulario, así que se rechaza entero.
// `src/test/invariantes/demo-escrituras.test.ts` falla si una ruta pública de escritura no usa una.

export type { ProblemaDemo };

export const MENSAJE_REGISTRO_ORG_EN_DEMO =
  "Proyecto sin datos reales: el registro de organizaciones no está disponible porque pide " +
  "un correo y una contraseña reales. Para recorrer el panel usa «Entrar como coordinador de ejemplo» en la pantalla de ingreso.";

export const MENSAJE_TEXTO_LIBRE_EN_DEMO =
  "Proyecto sin datos reales: no se aceptan datos personales (teléfono, cédula, correo ni " +
  "dirección) en los mensajes. Quítalos y vuelve a enviar. Si es una emergencia real, llama al 123 en Colombia.";

/**
 * Problemas de un texto libre en demo (lista vacía = admisible). Los problemas traen el nombre del
 * campo y el motivo, NUNCA el valor recibido: es seguro devolverlos al cliente y registrarlos.
 */
export function problemasDeTextoLibreDemo(campo: string, valor: string | undefined): ProblemaDemo[] {
  return problemasDeTexto(campo, valor);
}
