import type { MetadataRoute } from "next";
import { COLOR_MARCA, DESCRIPCION_SITIO, NOMBRE_SITIO } from "@/lib/sitio";

/**
 * PWA mínima: instalable en el celular. El service worker (/sw.js) solo muestra una pantalla de
 * emergencia sin conexión: la app NO funciona sin internet y aquí no se promete.
 */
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
    // Atajos al mantener pulsado el icono instalado (Android/escritorio). Solo rutas que existen y
    // son seguras de abrir en frío. /sos NO va aquí: su acceso depende de un turno humano activo.
    shortcuts: [
      { name: "Pedir ayuda", short_name: "Pedir ayuda", url: "/solicitar", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Ver el mapa", short_name: "Mapa", url: "/mapa", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
    ],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
