import type { NextConfig } from "next";

/**
 * Cabeceras de seguridad estáticas (iguales en toda petición). Referrer-Policy es clave para no
 * filtrar rutas con casoId; HSTS solo tiene efecto sobre HTTPS.
 *
 * La CSP completa (con nonce por petición) vive en src/proxy.ts + src/lib/csp.ts. Aquí se deja
 * SOLO `frame-ancestors 'none'` en modo enforce: los navegadores ignoran frame-ancestors en
 * Report-Only, así que sin esta línea el anti-clickjacking dependería del interruptor de la CSP.
 */
export const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  // same-origin aísla el grupo de contexto: una ventana abierta por un tercero no obtiene window.opener.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

/** Respuestas con datos de casos o de seguimiento: ni caché del navegador ni de intermediarios. */
export const rutasSinCache = ["/api/panel/:path*", "/api/solicitudes", "/api/seguimiento/:path*"];

const nextConfig: NextConfig = {
  // No anunciar el framework: quita un dato gratuito para quien busca versiones vulnerables.
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...rutasSinCache.map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "no-store" }],
      })),
    ];
  },
};

export default nextConfig;
