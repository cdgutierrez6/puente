import { getServerEnv } from "./env";
import { esModoDemo } from "./modo";

/**
 * Identidad pública y mapa de rutas del sitio. FUENTE ÚNICA para metadata, sitemap, robots,
 * manifest y la imagen OpenGraph: ninguno repite estos valores.
 */

export const NOMBRE_SITIO = "Puente";
export const DESCRIPCION_SITIO =
  "Conecta solicitudes de auxilio con quienes pueden resolverlas. Coordinación de ayuda ante desastres en Colombia, pensada para el celular.";
export const SLOGAN_SITIO = "Software libre para coordinar ayuda ante desastres.";

/** Color de marca. Debe coincidir con `--color-marca` de globals.css (lo verifica un test). */
export const COLOR_MARCA = "#b91c1c";

/**
 * Páginas públicas que SÍ se indexan (entran al sitemap). Cada ruta pública nueva debe
 * declararse aquí o en RUTAS_PUBLICAS_NO_INDEXABLES: un test recorre src/app y falla si falta,
 * para que nadie publique una página sin decidir si Google debe verla.
 */
export const RUTAS_INDEXABLES = [
  "/",
  "/solicitar",
  "/mapa",
  "/ayudar",
  "/recursos",
  "/preguntas-frecuentes",
  "/confianza",
  "/sos",
  "/apoyar",
  "/para-empresas",
  "/hoja-de-ruta",
  "/transparencia",
] as const;

/**
 * Públicas pero sin valor de búsqueda, o que todavía NO deben indexarse (formularios de gestión,
 * login, y contenido de la Ronda 3 pendiente de revisión humana). Mover una ruta a
 * RUTAS_INDEXABLES es una decisión de producto, no de estilo: exige que su contenido tenga
 * fuente y firma. Mientras tanto, estar aquí la deja fuera del sitemap.
 */
export const RUTAS_PUBLICAS_NO_INDEXABLES = [
  "/ayudar/registro",
  "/ingresar",
  "/demo",
  "/demo/panel",
  // Enlaces a servicios de terceros aún sin abrir ni verificar (ver src/content/buscar-persona.ts):
  // no se indexa hasta que alguien los confirme y la ruta pase a RUTAS_INDEXABLES.
  "/buscar-persona",
  // Ajustes de la app instalada (voz, país sin conexión): no es una página para el buscador.
  "/en-tu-celular",
  // Flujos de persona atrapada o testigo cercano (R3): son pasos de una emergencia, no páginas
  // para el buscador. Alguien que llega por Google a un paso intermedio sin contexto es riesgo, no ayuda.
  "/sos/atrapado",
  "/sos/atrapado/dictar",
  "/sos/atrapado/ubicacion",
  "/sos/cerca",
  // Guías por amenaza: los consejos siguen en BORRADOR (sin fuente primaria ni firma de experto)
  // y la ruta es dinámica. Se declara con el literal de carpeta porque así la nombra el inventario
  // de src/app; el sitemap nunca lista rutas dinámicas. Pasar a indexable cuando haya consejos publicados.
  "/recursos/[amenaza]",
  "/recursos/prepara-tu-telefono",
] as const;

/**
 * Prefijos que los rastreadores no deben visitar: datos de casos, sesión y el enlace-credencial
 * de la víctima (/seguimiento/<token>).
 */
export const PREFIJOS_NO_RASTREABLES = ["/panel", "/api", "/seguimiento", "/ingresar"] as const;

const URL_LOCAL = "http://localhost:3000";

/**
 * Resuelve la URL pública. Prioridad: AUTH_URL explícita → dominio de producción que Vercel
 * inyecta (VERCEL_PROJECT_PRODUCTION_URL, sin esquema) → localhost. Es una función pura para
 * poder probar cada rama sin tocar process.env.
 */
export function resolverUrlSitio(authUrl: string | undefined, hostVercel: string | undefined): URL {
  if (authUrl) return new URL(authUrl);
  if (hostVercel) return new URL(`https://${hostVercel}`);
  return new URL(URL_LOCAL);
}

export function urlSitio(): URL {
  return resolverUrlSitio(getServerEnv().AUTH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL);
}

/**
 * En demo NADA se indexa. Ojo: se logra con `noindex` en las páginas, NO bloqueando el
 * rastreo en robots.txt — un rastreador bloqueado nunca ve el noindex y la URL puede quedar
 * indexada igual por enlaces externos.
 */
export function debeIndexarse(): boolean {
  return !esModoDemo();
}
