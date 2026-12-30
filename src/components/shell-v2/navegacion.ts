import type { NombreIcono } from "@/components/ui";
import { CLAVE_SEGUIMIENTO } from "@/lib/almacen-seguimiento";

/**
 * Mapa de navegación del shell v2 (informe 10, §4.2). Es DATO, no marcado: así el menú, la barra
 * inferior y los tests leen la misma lista. Para añadir una página (p. ej. /apoyar, /para-empresas)
 * se agrega UNA línea aquí; un test comprueba que cada destino existe como página real.
 */
export interface EnlaceMenu {
  href: string;
  etiqueta: string;
}

export interface GrupoMenu {
  id: "persona-afectada" | "voluntaria" | "organizacion" | "apoyo";
  titulo: string;
  enlaces: readonly EnlaceMenu[];
}

/** Los cuatro públicos del sitio, en este orden: quien necesita ayuda va primero. */
export const GRUPOS_MENU: readonly GrupoMenu[] = [
  {
    id: "persona-afectada",
    titulo: "Necesito ayuda",
    enlaces: [
      { href: "/solicitar", etiqueta: "Pedir ayuda" },
      // Sin token: es la pantalla donde se pega el enlace propio, así que puede ir en cualquier ruta.
      { href: "/seguimiento", etiqueta: "Volver a tu caso" },
      { href: "/mapa", etiqueta: "Mapa de zonas" },
      { href: "/recursos", etiqueta: "Recursos y emergencias" },
      { href: "/sos", etiqueta: "Emergencia: qué hacer ahora" },
      { href: "/sos/atrapado", etiqueta: "Alguien está atrapado" },
      { href: "/buscar-persona", etiqueta: "Buscar a una persona" },
      { href: "/preguntas-frecuentes", etiqueta: "Preguntas frecuentes" },
    ],
  },
  {
    id: "voluntaria",
    titulo: "Quiero ayudar",
    enlaces: [{ href: "/ayudar", etiqueta: "Cómo ayudar" }],
  },
  {
    id: "organizacion",
    titulo: "Soy una organización",
    enlaces: [
      { href: "/ayudar/registro", etiqueta: "Registrar mi organización" },
      { href: "/ingresar", etiqueta: "Ingresar al panel" },
    ],
  },
  {
    id: "apoyo",
    titulo: "Probar o apoyar Puente",
    enlaces: [
      { href: "/demo", etiqueta: "Recorrer el proyecto" },
      { href: "/confianza", etiqueta: "Privacidad y confianza" },
      { href: "/apoyar", etiqueta: "Apoyar el proyecto" },
      { href: "/para-empresas", etiqueta: "Para empresas" },
      { href: "/hoja-de-ruta", etiqueta: "Hoja de ruta" },
      { href: "/transparencia", etiqueta: "Transparencia" },
    ],
  },
];

/** Atajos que se ven siempre en la cabecera de escritorio, sin abrir el menú. */
export const ENLACES_RAPIDOS: readonly EnlaceMenu[] = [
  { href: "/solicitar", etiqueta: "Pedir ayuda" },
  { href: "/mapa", etiqueta: "Mapa" },
  { href: "/ayudar", etiqueta: "Quiero ayudar" },
];

/**
 * Rutas de la persona afectada: las únicas con barra inferior. Fuera de ellas la barra sería
 * ruido (voluntaria, organización y visitas de evaluación no la necesitan).
 * La portada "/" NO está: en modo demo es una vitrina y su decisión pertenece a T2.1.
 * "/sos" (con /sos/atrapado y /sos/cerca) y "/buscar-persona" sí: son las pantallas de una emergencia y
 * sin la barra, al bajar, no quedaban a mano ni la llamada ni el resto del sitio.
 */
export const PREFIJOS_PERSONA_AFECTADA: readonly string[] = [
  "/solicitar",
  "/mapa",
  "/seguimiento",
  "/recursos",
  "/preguntas-frecuentes",
  "/sos",
  "/buscar-persona",
];

/** La clave del token vive en `@/lib/almacen-seguimiento`; se reexporta para quien la importaba de aquí. */
export { CLAVE_SEGUIMIENTO };

/** "/" solo coincide consigo misma; el resto coincide con la ruta y sus hijas ("/ayudar/registro"). */
export function esRutaActiva(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function esRutaPersonaAfectada(pathname: string): boolean {
  return PREFIJOS_PERSONA_AFECTADA.some((p) => esRutaActiva(pathname, p));
}

/**
 * Rutas donde "Mi caso" (cuyo enlace lleva el token de seguimiento) se pinta. PORQUÉ tan pocas:
 * el token es la credencial del caso; en /mapa o /recursos no aporta y solo dejaría la credencial
 * en el DOM de páginas donde alguien mira la pantalla o se comparten capturas.
 */
export const PREFIJOS_MI_CASO: readonly string[] = ["/seguimiento", "/solicitar"];

export function esRutaConMiCaso(pathname: string): boolean {
  return PREFIJOS_MI_CASO.some((p) => esRutaActiva(pathname, p));
}

export interface PestanaInferior {
  clave: "ayuda" | "mapa" | "mi-caso" | "llamar";
  etiqueta: string;
  href: string;
  icono: NombreIcono;
  /** Solo la pestaña de llamar sale de la app (tel:): no se marca como "página actual". */
  esLlamada?: boolean;
}

/** Tope defensivo: un token real es corto; algo enorme en localStorage no debe volverse una URL. */
const LARGO_MAXIMO_TOKEN = 200;

/** Ruta de "Mi caso" a partir de lo guardado en localStorage, o null si no hay un token usable. */
export function rutaMiCaso(tokenGuardado: string | null): string | null {
  const token = tokenGuardado?.trim();
  if (!token || token.length > LARGO_MAXIMO_TOKEN) return null;
  return `/seguimiento/${encodeURIComponent(token)}`;
}

/**
 * Las pestañas de la barra inferior. `Mi caso` solo aparece si esta persona ya hizo una
 * solicitud en este dispositivo. `Llamar` siempre está, y es la última: el pulgar derecho la alcanza.
 */
export function pestanasInferiores(
  numeroEmergencia: string,
  tokenGuardado: string | null,
  /** Falso en rutas donde el enlace con el token no debe pintarse (ver `esRutaConMiCaso`). */
  mostrarMiCaso = true,
): PestanaInferior[] {
  const miCaso = mostrarMiCaso ? rutaMiCaso(tokenGuardado) : null;
  return [
    { clave: "ayuda", etiqueta: "Ayuda", href: "/solicitar", icono: "mensaje" },
    { clave: "mapa", etiqueta: "Mapa", href: "/mapa", icono: "mapa" },
    ...(miCaso ? [{ clave: "mi-caso", etiqueta: "Mi caso", href: miCaso, icono: "personas" } as const] : []),
    { clave: "llamar", etiqueta: "Llamar", href: `tel:${numeroEmergencia}`, icono: "telefono", esLlamada: true },
  ];
}
