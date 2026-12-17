import { numeroPrincipalParaMostrar, paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";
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
 * Qué número ofrece el shell en una ruta. Solo las rutas de `RUTAS_QUE_HONRAN_PAIS` leen `?pais=`:
 * allí la persona dice que no está en Colombia, y el shell no puede seguir ofreciendo el 123 por
 * encima del número que la página sí resuelve. En otras rutas el parámetro no significa nada.
 * Pura, para probarla sin router.
 */
export function numeroDelShellPara(pathname: string, paisParam: string | null): string {
  if (!rutaHonraPais(pathname)) return NUMERO_EMERGENCIA_SHELL;
  // La misma función que usan las páginas (`paisDeParametro`): el shell no puede decir otro número.
  return numeroPrincipalParaMostrar(resolverNumerosEmergencia(paisDeParametro(paisParam)));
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
