import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";
import { CSP_MODO, NONCE_HEADER, construirCsp, generarNonce, nombreHeaderCsp } from "@/lib/csp";

/**
 * Proxy (antes "middleware") de Next 16. Hace dos cosas:
 *  1. Protege /panel con la config edge-safe de Auth.js (sin argon2/Prisma en edge).
 *  2. Emite la CSP con un nonce nuevo por petición y se lo pasa a Next por cabecera de petición.
 *
 * NO se usa la forma `auth((req) => ...)` de Auth.js: con un handler propio, Auth.js ignora el
 * resultado del callback `authorized` y /panel quedaría abierto. Se llama a `auth` sin handler y
 * se respeta su respuesta si es una redirección.
 */
const authHandler = NextAuth(authConfig).auth as unknown as (
  req: NextRequest,
  ev: NextFetchEvent,
) => Promise<Response>;

const PREFIJO_PANEL = "/panel";

function esRutaProtegida(pathname: string): boolean {
  return pathname === PREFIJO_PANEL || pathname.startsWith(`${PREFIJO_PANEL}/`);
}

export default async function proxy(req: NextRequest, ev: NextFetchEvent): Promise<Response> {
  let cookiesDeSesion: string[] = [];

  if (esRutaProtegida(req.nextUrl.pathname)) {
    const decision = await authHandler(req, ev);
    // Redirección (a /ingresar) o cualquier respuesta que no sea "continuar": se respeta tal cual.
    if (decision.headers.has("Location") || !decision.headers.has("x-middleware-next")) {
      return decision;
    }
    cookiesDeSesion = decision.headers.getSetCookie();
  }

  const nonce = generarNonce();
  const csp = construirCsp({ nonce, desarrollo: process.env.NODE_ENV !== "production" });
  const nombreCsp = nombreHeaderCsp(CSP_MODO);

  const headersPeticion = new Headers(req.headers);
  headersPeticion.set(NONCE_HEADER, nonce);
  // Next extrae el nonce de la CSP de la petición para marcar sus propios <script>.
  headersPeticion.set(nombreCsp, csp);

  const respuesta = NextResponse.next({ request: { headers: headersPeticion } });
  respuesta.headers.set(nombreCsp, csp);
  for (const cookie of cookiesDeSesion) respuesta.headers.append("set-cookie", cookie);
  return respuesta;
}

// Next exige que `config` sea estáticamente analizable: los patrones van en literal, no en constantes.
export const config = {
  // "/panel/:path*" se conserva TAL CUAL como garantía explícita de la protección: así una ruta
  // del panel con punto en el nombre no cae por la exclusión de "archivos con extensión" del
  // segundo patrón, que cubre las páginas públicas (no API ni assets) para darles su nonce.
  matcher: [
    "/panel/:path*",
    "/((?!api(?:/|$)|_next/static|_next/image|favicon.ico|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
