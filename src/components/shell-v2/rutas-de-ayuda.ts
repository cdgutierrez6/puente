/**
 * Dónde NO se ofrece patrocinio (invariante 3 del juez): en las pantallas de quien pide o necesita
 * ayuda no se muestran "Para empresas", "Hoja de ruta" ni "Transparencia". Quien está en una
 * emergencia no debe toparse con una petición de apoyo a Puente.
 *
 * Es la ÚNICA fuente de verdad de esa regla: el menú la lee y un test la comprueba. Para proteger
 * otra ruta o esconder otro enlace de patrocinio se agrega UNA línea aquí.
 * Importa `esRutaActiva` de `navegacion.ts` (solo lectura): no se duplica la lógica de prefijos.
 */
import { esRutaActiva } from "./navegacion";

/** Rutas de ayuda (y sus hijas): SOS, solicitud y seguimiento de un caso. */
export const PREFIJOS_RUTAS_DE_AYUDA: readonly string[] = ["/sos", "/solicitar", "/seguimiento", "/en-tu-celular"];

/** Destinos de patrocinio/empresas que se esconden del menú en las rutas de ayuda. */
export const ENLACES_A_ESCONDER_EN_AYUDA: readonly string[] = ["/para-empresas", "/hoja-de-ruta", "/transparencia", "/apoyar"];

/**
 * Título alterno de un grupo del menú en las rutas de ayuda. El grupo "apoyo" se llama "Probar o
 * apoyar Puente": sin los enlaces de patrocinio, "apoyar" sería una invitación sin destino.
 */
export const TITULO_DE_GRUPO_EN_RUTAS_DE_AYUDA: Readonly<Record<string, string>> = {
  apoyo: "Probar Puente",
};

/** `pathname` puede ser null (fuera del router, p. ej. en pruebas): ahí no se oculta nada. */
export function esRutaDeAyuda(pathname: string | null): boolean {
  return pathname !== null && PREFIJOS_RUTAS_DE_AYUDA.some((p) => esRutaActiva(pathname, p));
}

export const esEnlaceAEsconderEnAyuda = (href: string): boolean => ENLACES_A_ESCONDER_EN_AYUDA.includes(href);
