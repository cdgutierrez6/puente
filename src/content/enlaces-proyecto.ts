/**
 * Enlaces del proyecto: ÚNICA fuente de verdad. Antes la URL del repositorio estaba escrita en
 * cuatro archivos y la de Sponsors en dos, y los enlaces a archivos mezclaban `/blob/master/` y
 * `/blob/HEAD/`. Cambiar de dueño, de nombre o de rama principal es ahora un cambio de una línea.
 *
 * Un test (src/__tests__/diseno/fuente-unica.test.ts) falla si alguien vuelve a escribir estas
 * URLs a mano en otro archivo: importa de aquí.
 */

import { URL_REPOSITORIO } from "./enlaces-codigo";

/** Se reexportan para no romper imports: viven en enlaces-codigo.ts. */
export { URL_CONTRIBUIR, URL_REPOSITORIO, urlEnRepo } from "./enlaces-codigo";

/** Tareas abiertas en las que alguien de fuera puede ayudar. */
export const URL_ISSUES = `${URL_REPOSITORIO}/issues`;

/** Único destino de dinero de todo el sitio (GitHub Sponsors). Nunca dentro de /sos ni /solicitar. */
export const URL_SPONSORS = "https://github.com/sponsors/cdgutierrez6";
