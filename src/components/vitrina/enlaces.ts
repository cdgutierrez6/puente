/** Destinos de la vitrina. Una sola fuente: el texto y los tests leen de aquí. */
import { URL_REPOSITORIO, URL_SPONSORS, urlEnRepo } from "@/content/enlaces-proyecto";

export { URL_REPOSITORIO, URL_SPONSORS };
export const URL_LICENCIA = urlEnRepo("LICENSE");
export const URL_CI = `${URL_REPOSITORIO}/actions/workflows/ci.yml`;
/** Ancla del recorrido de 60 s embebido en la misma portada. */
export const ANCLA_DEMO = "#recorrido";
/** Ruta que crea T2.3; hasta entonces responde 404 (ver pendientes de T2.1). */
export const RUTA_EMPRESAS = "/para-empresas";
