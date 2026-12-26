/**
 * Enlaces al CÓDIGO del proyecto. Van aparte de `enlaces-proyecto.ts` porque el pie los carga en las
 * pantallas de emergencia, y allí no puede llegar ni el módulo que nombra el destino de dinero.
 */

/** Código del proyecto, público y auditable. */
export const URL_REPOSITORIO = "https://github.com/cdgutierrez6/puente";

/**
 * Enlace a un archivo del repositorio. Usa `HEAD` y no `master`/`main` para no depender del
 * nombre de la rama principal: si se renombra, los enlaces siguen funcionando.
 */
export function urlEnRepo(ruta: string): string {
  return `${URL_REPOSITORIO}/blob/HEAD/${ruta.replace(/^\/+/, "")}`;
}

/** Guía para contribuir (raíz del repo; lo vigila enlaces-repo-existen.test.ts). */
export const URL_CONTRIBUIR = urlEnRepo("CONTRIBUTING.md");
