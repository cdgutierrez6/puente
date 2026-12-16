/**
 * Política de caché de /api/geo. Una sola fuente de verdad para que el test fije los valores.
 *
 * - Datos con `?v=<versión vigente>`: la URL cambia cuando cambian los datos, así que se pueden
 *   cachear "para siempre" (`immutable`): cero peticiones repetidas con mala señal.
 * - Datos SIN `?v=` y manifiesto: la versión vigente puede cambiar, así que caducan pronto y
 *   se revalidan en segundo plano.
 * - Errores: nunca se cachean (un 503 guardado en el CDN rompería la lista para todos).
 */
export const CACHE_INMUTABLE = "public, max-age=31536000, s-maxage=31536000, immutable";
export const CACHE_CORTO = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";
export const CACHE_ERROR = "no-store";

/** Tope por IP y minuto. Un cliente legítimo pide 1 manifiesto + 1-3 archivos y los cachea. */
export const LIMITE_GEO = { maximo: 60, ventanaMs: 60_000 } as const;

export function cacheControlDatos(versionPedida: string | null, versionVigente: string): string {
  return versionPedida === versionVigente ? CACHE_INMUTABLE : CACHE_CORTO;
}
