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
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(self)" },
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

/**
 * /api/geo lee `public/geo/` con fs. En Vercel `public/` lo sirve el CDN y NO viaja dentro de la
 * función, así que sin esta inclusión el endpoint respondería 503 y el asistente de solicitud
 * (PUENTE_UI=v2) no tendría municipios. Hay un test que fija esta relación.
 */
export const archivosTrazadosGeo = {
  "/api/geo": ["./public/geo/**/*"],
  "/api/geo/**": ["./public/geo/**/*"],
};

/**
 * /apoyar lee data/fondos.csv con fs (libro.ts, ruta relativa a process.cwd()). Hoy la página se
 * prerenderiza en el build y no lo necesita, pero si pasa a render dinámico (p. ej. por añadir
 * cookies() o un revalidate corto) en Vercel `data/` no viajaría en la función y la página
 * rompería sin avisar. Incluirlo cuesta pocos KB y evita ese fallo. Un test fija la relación.
 */
export const archivosTrazadosLibro = {
  "/apoyar": ["./data/fondos.csv"],
};

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { ...archivosTrazadosGeo, ...archivosTrazadosLibro },
  // Salida `standalone` (respaldada por node_modules/next/dist/docs/app/api-reference/config/
  // next-config-js/output.md): server.js mínimo con solo los archivos trazados, para la imagen
  // Docker. Es opt-in por variable de build (la fija el Dockerfile) para no alterar el build de
  // Vercel ni el `next start` local: sin PUENTE_OUTPUT el comportamiento es el de siempre.
  ...(process.env.PUENTE_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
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
