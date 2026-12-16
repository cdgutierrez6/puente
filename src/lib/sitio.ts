import { getServerEnv } from "./env";
import { esModoDemo } from "./modo";

/**
 * Identidad pública y mapa de rutas del sitio. FUENTE ÚNICA para metadata, sitemap, robots,
 * manifest y la imagen OpenGraph: ninguno repite estos valores.
 */

export const NOMBRE_SITIO = "Puente";
export const DESCRIPCION_SITIO =
  "Conecta solicitudes de auxilio con quienes pueden resolverlas. Coordinación de ayuda ante desastres en Colombia, pensada para el celular.";
export const SLOGAN_SITIO = "Ayuda que llega a quien la necesita.";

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

/** Públicas pero sin valor de búsqueda (formularios de gestión, login). */
export const RUTAS_PUBLICAS_NO_INDEXABLES = ["/ayudar/registro", "/ingresar", "/demo", "/demo/panel"] as const;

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
