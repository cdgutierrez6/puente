import type { MetadataRoute } from "next";
import { PREFIJOS_NO_RASTREABLES, debeIndexarse, urlSitio } from "@/lib/sitio";

/**
 * robots.txt. En demo NO se bloquea el sitio entero: el `noindex` de las páginas solo funciona si
 * el rastreador puede LEERLAS (ver debeIndexarse). Lo privado se bloquea siempre; el sitemap solo
 * se anuncia cuando hay algo que indexar.
 */
export default function robots(): MetadataRoute.Robots {
  const indexable = debeIndexarse();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...PREFIJOS_NO_RASTREABLES] }],
    ...(indexable ? { sitemap: new URL("/sitemap.xml", urlSitio()).toString() } : {}),
  };
}
