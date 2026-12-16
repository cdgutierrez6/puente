import { paisDesdeParametro } from "@/components/sos/compartir";
import { numeroPrincipalParaMostrar, resolverNumerosEmergencia } from "@/content/emergencia";
import { esRutaActiva } from "./navegacion";

/** Número del shell cuando no se sabe de otro lugar: Colombia, único país donde opera Puente. */
export const NUMERO_EMERGENCIA_SHELL = numeroPrincipalParaMostrar(resolverNumerosEmergencia("CO"));

/**
 * Rutas donde la persona puede decir que NO está en Colombia, y por tanto donde `?pais=` cambia el
 * número del shell. /sos lo recibe por enlace; /solicitar lo escribe el asistente al elegir país
 * (`pais-en-url.ts`) y lo publica al shell por `pais-activo.ts`. Añadir una ruta aquí es declarar que su página resuelve el mismo país.
 */
export const RUTAS_QUE_HONRAN_PAIS = ["/sos", "/solicitar"] as const;

export function rutaHonraPais(pathname: string): boolean {
  return RUTAS_QUE_HONRAN_PAIS.some((ruta) => esRutaActiva(pathname, ruta));
}

/**
 * Parámetro para "No encuentro mi lugar": un código que no está en el registro, así que
 * `resolverNumerosEmergencia` devuelve "sin-certeza" (112 de respaldo) y nunca el 123.
 */
export const PAIS_NO_ENCONTRADO_PARAM = "XX";

/**
 * Normaliza `?pais=` fallando CERRADO: ausente (undefined/null) es Colombia, el caso por defecto;
 * presente pero que no son dos letras ("MEX", "México", " MX", "M1", "") NO se adivina como
 * Colombia, porque ofrecer el 123 a alguien que escribió mal su país es el error peligroso.
 * Se devuelve PAIS_NO_ENCONTRADO_PARAM (112 de respaldo). Con varios valores manda el primero.
 */
export function paisDeParametroSeguro(valor: string | string[] | null | undefined): string {
  if (valor === undefined || valor === null) return "CO";
  const bruto = Array.isArray(valor) ? valor[0] : valor;
  return typeof bruto === "string" && /^[A-Za-z]{2}$/.test(bruto) ? bruto.toUpperCase() : PAIS_NO_ENCONTRADO_PARAM;
}

/**
 * Qué número ofrece el shell en una ruta. Solo las rutas de `RUTAS_QUE_HONRAN_PAIS` leen `?pais=`:
 * allí la persona dice que no está en Colombia, y el shell no puede seguir ofreciendo el 123 por
 * encima del número que la página sí resuelve. En otras rutas el parámetro no significa nada.
 * Pura, para probarla sin router.
 */
export function numeroDelShellPara(pathname: string, paisParam: string | null): string {
  if (!rutaHonraPais(pathname)) return NUMERO_EMERGENCIA_SHELL;
  // /sos conserva su contrato (`paisDesdeParametro`: lo mal formado es Colombia) para que el shell diga
  // lo mismo que la página; /solicitar falla cerrado. Unificarlos es decisión de producto pendiente.
  const pais = esRutaActiva(pathname, "/solicitar") ? paisDeParametroSeguro(paisParam) : paisDesdeParametro(paisParam ?? undefined);
  return numeroPrincipalParaMostrar(resolverNumerosEmergencia(pais));
}

/**
 * País que manda en el shell. En /solicitar (la única ruta con un asistente que fija país), si el asistente ya fijó uno (`paisActivo`
 * distinto de `undefined`, ver `pais-activo.ts`) gana sobre la URL: la URL puede ir por detrás porque
 * `replaceState` no siempre llega a `useSearchParams`. En el resto (servidor, hidratación, /sos, que
 * conserva su contrato de enlace, y rutas sin país) manda la URL, como siempre. `null` = Colombia fijada por el asistente. Pura.
 */
export function paisEfectivoDelShell(pathname: string, paisUrl: string | null, paisActivo: string | null | undefined): string | null {
  if (paisActivo !== undefined && esRutaActiva(pathname, "/solicitar")) return paisActivo;
  return paisUrl;
}
