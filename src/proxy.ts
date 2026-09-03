import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

/**
 * Proxy (antes "middleware") de Next 16. Usa SOLO la config edge-safe de Auth.js: el callback
 * `authorized` protege /panel leyendo el JWT, sin cargar argon2/Prisma en el runtime edge.
 */
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/panel/:path*"],
};
