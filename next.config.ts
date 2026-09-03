import type { NextConfig } from "next";

/**
 * Cabeceras de seguridad base. Referrer-Policy es clave para no filtrar rutas con casoId;
 * frame-ancestors 'none' evita clickjacking. La CSP se endurece en F5 (necesita afinar
 * los orígenes reales del deploy). HSTS solo tiene efecto sobre HTTPS.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
