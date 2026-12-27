import { numeroPrincipalParaMostrar, paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";
import { esRutaActiva } from "./navegacion";

/** Número del shell cuando no se sabe de otro lugar: Colombia, único país donde opera Puente. */
export const NUMERO_EMERGENCIA_SHELL = numeroPrincipalParaMostrar(resolverNumerosEmergencia("CO"));

/**
 * Rutas con selector de país propio: no necesitan la nota "en Colombia · ¿Estás en otro país?" junto
 * al número del shell porque el cambio está en la página.
 */
export const RUTAS_CON_SELECTOR_DE_PAIS = ["/sos", "/solicitar"] as const;

export function rutaConSelectorDePais(pathname: string): boolean {
  return RUTAS_CON_SELECTOR_DE_PAIS.some((ruta) => esRutaActiva(pathname, ruta));
}

/**
 * ¿La barra del shell debe decir de qué país es su número? Sí donde la ruta no tiene selector y,
 * además, en /solicitar fuera de Colombia: ahí el número cambia al elegir país y sin nombrarlo no
 * se sabe de dónde es. En /sos lo dice la propia página. Pura.
 */
export function shellDiceElLugar(pathname: string, paisParam: string | null): boolean {
  if (!rutaConSelectorDePais(pathname)) return true;
  return esRutaActiva(pathname, "/solicitar") && esPaisFueraDeColombia(paisParam);
}

/** ¿La persona dijo estar fuera de Colombia? (un `?pais=` ilegible también cuenta: falla cerrado). */
export function esPaisFueraDeColombia(paisParam: string | null): boolean {
  return paisDeParametro(paisParam) !== "CO";
}

/**
 * Cierto donde el número del shell es el de Colombia porque nadie ha dicho dónde está y la ruta no
 * tiene selector (/, /mapa…): allí va rotulado "en Colombia" con la forma de cambiarlo. Pura.
 */
export function numeroSoloValeEnColombia(pathname: string, paisParam: string | null = null): boolean {
  return !rutaConSelectorDePais(pathname) && !esPaisFueraDeColombia(paisParam);
}

/**
 * Todos los números que el shell ofrece para `?pais=`, en CUALQUIER ruta: el país elegido acompaña
 * a la persona y el shell nunca ofrece el 123 de Colombia como si fuera el de otro lugar. El local
 * va primero; sin confirmar (o sin certeza) se suman los de respaldo, los mismos de la página. Pura.
 */
export function numerosDelShellPara(paisParam: string | null): readonly string[] {
  // La misma función que usan las páginas (`paisDeParametro`): el shell no puede decir otro número.
  const numeros = resolverNumerosEmergencia(paisDeParametro(paisParam));
  if (numeros.estado === "sin-certeza") return numeros.respaldoGlobal;
  const local = numeros.registro.numeroPrincipal;
  return numeros.estado === "sin-curar" ? [local, ...numeros.respaldoGlobal] : [local];
}

/** El número que el shell ofrece primero. */
export function numeroDelShellPara(paisParam: string | null): string {
  return numerosDelShellPara(paisParam)[0];
}

/**
 * País que manda en el shell. En /solicitar (la única ruta con un asistente que fija país), si el asistente ya fijó uno (`paisActivo`
 * distinto de `undefined`, ver `pais-activo.ts`) gana sobre la URL: la URL puede ir por detrás porque
 * `replaceState` no siempre llega a `useSearchParams`. En el resto manda la URL. `null` = Colombia fijada por el asistente. Pura.
 */
export function paisEfectivoDelShell(pathname: string, paisUrl: string | null, paisActivo: string | null | undefined): string | null {
  if (paisActivo !== undefined && esRutaActiva(pathname, "/solicitar")) return paisActivo;
  return paisUrl;
}

/**
 * Conserva el país al navegar por el sitio: sin esto, quien eligió México y abre el mapa volvía a ver
 * el 123. Viaja en la URL y NO se guarda nada en el teléfono (varias pantallas prometen no guardar).
 * No cambia los enlaces externos, `tel:`, anclas, los que ya traen `?pais=` ni, con Colombia, ninguno. Pura.
 */
export function hrefConPaisDelShell(href: string, pais: string | null): string {
  if (!pais || !esPaisFueraDeColombia(pais) || !href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, "http://puente.invalid");
  // `new URL` normaliza "/..//otro.sitio" a "//otro.sitio", que al navegar saldría del sitio.
  if (url.pathname.startsWith("//")) return href;
  if (url.searchParams.has("pais") || url.pathname.startsWith("/api/")) return href;
  url.searchParams.set("pais", paisDeParametro(pais));
  return `${url.pathname}${url.search}${url.hash}`;
}
