/**
 * Commit que está desplegado, abreviado, para comprobar qué versión se está mirando. Lo pone Vercel
 * (VERCEL_GIT_COMMIT_SHA); fuera de Vercel no existe y no se muestra nada: mejor callar que inventar.
 */
export function versionDesplegada(sha: string | undefined = process.env.VERCEL_GIT_COMMIT_SHA): string | null {
  return sha && /^[0-9a-f]{7,40}$/i.test(sha) ? sha.slice(0, 7) : null;
}
