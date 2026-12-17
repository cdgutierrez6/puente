/**
 * Enlaces del proyecto: ÚNICA fuente de verdad. Antes la URL del repositorio estaba escrita en
 * cuatro archivos y la de Sponsors en dos, y los enlaces a archivos mezclaban `/blob/master/` y
 * `/blob/HEAD/`. Cambiar de dueño, de nombre o de rama principal es ahora un cambio de una línea.
 *
 * Un test (src/__tests__/diseno/fuente-unica.test.ts) falla si alguien vuelve a escribir estas
 * URLs a mano en otro archivo: importa de aquí.
 */

/** Código del proyecto, público y auditable. */
export const URL_REPOSITORIO = "https://github.com/cdgutierrez6/puente";

/** Único destino de dinero de todo el sitio (GitHub Sponsors). Nunca dentro de /sos ni /solicitar. */
export const URL_SPONSORS = "https://github.com/sponsors/cdgutierrez6";

/**
 * Enlace a un archivo del repositorio. Usa `HEAD` y no `master`/`main` para no depender del
 * nombre de la rama principal: si se renombra, los enlaces siguen funcionando.
 */
export function urlEnRepo(ruta: string): string {
  return `${URL_REPOSITORIO}/blob/HEAD/${ruta.replace(/^\/+/, "")}`;
}
