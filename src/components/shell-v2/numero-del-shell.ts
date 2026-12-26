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
 * Cierto donde el número del shell es el de Colombia porque la ruta no sabe dónde está la persona
 * (/, /mapa…), aunque antes haya elegido otro país: allí el número debe ir rotulado "en Colombia"
 * con la forma de cambiarlo (`NotaNumeroDeColombia`). Pura.
 */
export function numeroSoloValeEnColombia(pathname: string): boolean {
  return !rutaHonraPais(pathname);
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
 * Todos los números que el shell ofrece. Con número local en el registro, solo ese; sin certeza, los de
 * respaldo ("112" y "911"), los mismos que muestra la página: el shell no elige uno por su cuenta.
 * El primero es siempre `numeroDelShellPara`. Pura.
 */
export function numerosDelShellPara(pathname: string, paisParam: string | null): readonly string[] {
  if (!rutaHonraPais(pathname)) return [NUMERO_EMERGENCIA_SHELL];
  const numeros = resolverNumerosEmergencia(paisDeParametro(paisParam));
  return numeros.estado === "sin-certeza" ? numeros.respaldoGlobal : [numeros.registro.numeroPrincipal];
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

/**
 * Conserva el país al navegar dentro de las rutas que lo honran: sin esto, quien eligió Venezuela en
 * /solicitar y pasa a /sos volvía a ver el 123. Viaja en la URL y no se guarda nada en el teléfono
 * (esas pantallas prometen no guardar). Fuera de esas rutas, o con Colombia, el enlace no cambia. Pura.
 */
export function hrefConPaisDelShell(href: string, pathname: string, pais: string | null): string {
  if (!pais || !rutaHonraPais(pathname) || !rutaHonraPais(href) || href.includes("?")) return href;
  return `${href}?pais=${encodeURIComponent(pais)}`;
}
