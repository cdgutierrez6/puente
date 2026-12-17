/**
 * Registro de fuentes de los consejos y su lista blanca (T10.4; 09 §11.3 y 10b §6.2).
 *
 * Regla: un consejo solo se renderiza si cada fuente que lo respalda es https, de un dominio de
 * la lista blanca y tiene fecha de consulta. La lista blanca es una decisión editorial: añadir
 * un dominio es un cambio revisado (PR), nunca algo que se hace "para que pase el test".
 */
import type { Fuente } from "./tipos";

/**
 * Dominios autorizados, por entidad (09 §11.3). Se admite el dominio y sus subdominios.
 * Los hosts son los oficiales de cada entidad; NO VERIFICADO contra tráfico real, y el job semanal
 * de enlaces (invariante 10) es quien detecta si alguno cambió.
 */
export const LISTA_BLANCA_FUENTES: ReadonlyArray<{ entidad: string; dominios: readonly string[] }> = [
  { entidad: "UNGRD", dominios: ["gestiondelriesgo.gov.co"] },
  { entidad: "SGC", dominios: ["sgc.gov.co"] },
  { entidad: "IDEAM", dominios: ["ideam.gov.co"] },
  { entidad: "Cruz Roja Colombiana", dominios: ["cruzrojacolombiana.org"] },
  { entidad: "IFRC", dominios: ["ifrc.org"] },
  { entidad: "INSARAG", dominios: ["insarag.org"] },
  { entidad: "FEMA / Ready.gov", dominios: ["fema.gov", "ready.gov"] },
  { entidad: "CDC", dominios: ["cdc.gov"] },
  { entidad: "OMS", dominios: ["who.int"] },
  { entidad: "Avalanche.org", dominios: ["avalanche.org"] },
];

/** Dominio de la UNGRD: la excepción provisional (D-13-3) solo acepta fuentes de esta entidad. */
export const DOMINIOS_UNGRD: readonly string[] = ["gestiondelriesgo.gov.co"];

/**
 * Fuentes registradas. Hoy vacío a propósito: las añaden T10.9 y T10.14 junto a sus consejos, cada
 * una con la URL realmente abierta y su fecha de consulta (el juez 14 no pudo abrir la guía UNGRD,
 * así que nadie debe registrarla de memoria).
 */
export const FUENTES: readonly Fuente[] = [];

/** Devuelve el host en minúsculas si es una URL https válida; si no, null. */
export function hostHttps(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.username === "" && u.password === "" ? u.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

/** Coincide el dominio exacto o un subdominio real ("evilready.gov" NO coincide con "ready.gov"). */
export function hostEnDominios(host: string, dominios: readonly string[]): boolean {
  return dominios.some((d) => host === d || host.endsWith(`.${d}`));
}

export function estaEnListaBlanca(url: string): boolean {
  const host = hostHttps(url);
  return host !== null && LISTA_BLANCA_FUENTES.some((e) => hostEnDominios(host, e.dominios));
}

export function esFuenteUngrd(fuente: Fuente): boolean {
  const host = hostHttps(fuente.url);
  return host !== null && hostEnDominios(host, DOMINIOS_UNGRD);
}

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Problemas de una fuente (lista vacía = válida). Los reutiliza el resolver y los tests. */
export function problemasDeFuente(f: Fuente): string[] {
  const p: string[] = [];
  if (hostHttps(f.url) === null) p.push("la url debe ser https válida y sin credenciales");
  else if (!estaEnListaBlanca(f.url)) p.push("el dominio no está en la lista blanca");
  if (!FECHA_ISO.test(f.fechaConsulta)) p.push("fechaConsulta debe ser AAAA-MM-DD");
  return p;
}

export function buscarFuente(id: string, fuentes: readonly Fuente[] = FUENTES): Fuente | undefined {
  return fuentes.find((f) => f.id === id);
}

/** Para el job semanal de enlaces rotos (invariante 10): URLs únicas, ordenadas. No rompe el build. */
export function urlsParaVerificar(fuentes: readonly Fuente[] = FUENTES): string[] {
  return [...new Set(fuentes.map((f) => f.url))].sort();
}
