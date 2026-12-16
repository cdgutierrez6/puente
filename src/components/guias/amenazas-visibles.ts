/**
 * Qué amenazas se ofrecen en "¿Qué pasa?" de /recursos y cómo se llaman en la URL y en pantalla (T10.15).
 *
 * El CATÁLOGO (`src/content/amenazas.ts`) es la fuente de verdad de QUÉ amenazas existen; aquí solo
 * viven los nombres para personas y los slugs de URL. Un test obliga a que toda amenaza del catálogo
 * tenga nombre aquí (o esté excluida a propósito), así que añadir una amenaza sin nombre rompe la build.
 */
import { IDS_AMENAZA, type IdAmenaza } from "@/content/amenazas";

/** Nombres en español de Colombia, sin jerga (la lista negra del glosario se prueba en tests). */
export const NOMBRE_DE_AMENAZA: Readonly<Record<Exclude<IdAmenaza, "OTRO">, string>> = {
  SISMO: "Temblor o sismo",
  TSUNAMI: "Tsunami (maremoto)",
  INUNDACION: "Inundación",
  AVENIDA_TORRENCIAL: "Creciente súbita de un río (avenida torrencial)",
  DESLIZAMIENTO: "Derrumbe o deslizamiento de tierra",
  ERUPCION_VOLCANICA: "Erupción de un volcán",
  CICLON_TROPICAL: "Huracán o ciclón",
  INCENDIO_FORESTAL: "Incendio forestal",
  TORMENTA_SEVERA: "Tormenta fuerte",
  SEQUIA: "Sequía",
  OLA_DE_CALOR: "Ola de calor",
  OLA_DE_FRIO: "Ola de frío",
  AVALANCHA_NIEVE: "Avalancha de nieve",
  INCENDIO: "Incendio",
};

/**
 * "OTRO" no es una amenaza con guía: es el comodín del formulario. Ofrecerlo como "guía" sería
 * mostrar una página vacía con aspecto de consejo.
 */
export const AMENAZAS_VISIBLES: readonly Exclude<IdAmenaza, "OTRO">[] = IDS_AMENAZA.filter(
  (id): id is Exclude<IdAmenaza, "OTRO"> => id !== "OTRO",
);

/** "ERUPCION_VOLCANICA" -> "erupcion-volcanica". Pura y reversible solo vía `amenazaDeSlug`. */
export function slugDeAmenaza(id: IdAmenaza): string {
  return id.toLowerCase().replaceAll("_", "-");
}

/** Slug de la URL -> amenaza, o null si no existe (la página responde 404, no inventa una guía). */
export function amenazaDeSlug(slug: string): Exclude<IdAmenaza, "OTRO"> | null {
  return AMENAZAS_VISIBLES.find((id) => slugDeAmenaza(id) === slug) ?? null;
}

export const rutaDeGuia = (id: IdAmenaza): string => `/recursos/${slugDeAmenaza(id)}`;
