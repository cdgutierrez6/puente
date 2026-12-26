/**
 * Ilustraciones de la portada, hechas con IA. No muestran hechos ni personas reales, y Puente no
 * las puede presentar como si lo fueran: el rótulo va visible en TODAS (un test lo exige).
 * Los archivos salen de scripts/imagenes-portada.mjs.
 */
export const ROTULO_IA = "Imagen ilustrativa creada con IA: así queremos que se use Puente";

export const ANCHOS = [480, 800, 1200, 1600] as const;
export const ANCHO_INTRINSECO = 1600;
export const ALTO_INTRINSECO = 900;

export interface Ilustracion {
  nombre: "entrega" | "acopio" | "vecinos";
  alt: string;
}

export const ILUSTRACIONES = {
  entrega: {
    nombre: "entrega",
    alt: "Un hombre con un celular y una caja de víveres conversa con una pareja de adultos mayores en la puerta de una casa de ladrillo, en una zona rural con barro.",
  },
  acopio: {
    nombre: "acopio",
    alt: "En un salón de acopio, un hombre revisa un celular junto a un computador con un mapa mientras un hombre y una mujer empacan cajas de ayuda.",
  },
  vecinos: {
    nombre: "vecinos",
    alt: "Una mujer y dos hombres miran juntos un celular en una calle con barro y costales, después de una inundación.",
  },
} as const satisfies Record<string, Ilustracion>;

export const rutaDeImagen = (nombre: Ilustracion["nombre"], ancho: number, formato: "avif" | "webp") =>
  `/portada/${nombre}-${ancho}.${formato}`;
