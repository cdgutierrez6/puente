import type { MetadataRoute } from "next";
import { RUTAS_INDEXABLES, debeIndexarse, urlSitio } from "@/lib/sitio";

/**
 * Solo páginas públicas canónicas e indexables. En demo el sitemap va VACÍO: las páginas llevan
 * noindex, y listar en un sitemap URLs que piden no indexarse le manda señales contradictorias a
 * Google. Nunca incluye /panel, /seguimiento ni datos de ejemplo.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!debeIndexarse()) return [];
  const base = urlSitio();
  return RUTAS_INDEXABLES.map((ruta) => ({
    url: new URL(ruta, base).toString(),
    changeFrequency: ruta === "/mapa" ? "hourly" : "monthly",
    priority: ruta === "/" ? 1 : 0.7,
  }));
}
