import type { MetadataRoute } from "next";
import { COLOR_MARCA, DESCRIPCION_SITIO, NOMBRE_SITIO } from "@/lib/sitio";

/** PWA mínima: instalable en el celular. Sin service worker: no se promete uso sin conexión. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Puente — coordinación de ayuda ante desastres",
    short_name: NOMBRE_SITIO,
    description: DESCRIPCION_SITIO,
    lang: "es-CO",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: COLOR_MARCA,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
