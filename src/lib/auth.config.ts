import type { NextAuthConfig } from "next-auth";
import type { Rol } from "@prisma/client";

/**
 * Configuración BASE de Auth.js — EDGE-SAFE (sin argon2, sin Prisma, sin providers pesados).
 * La usa el middleware (runtime edge) para proteger rutas leyendo el JWT. El proveedor de
 * credenciales (que sí usa argon2) vive solo en auth.ts (runtime Node).
 */
export const authConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/ingresar" },
  providers: [], // se añaden en auth.ts (Node)
  callbacks: {
    // Protección de rutas para el proxy: /panel exige sesión con rol >= VOLUNTARIO (PUBLICO no entra).
    authorized({ auth, request }) {
      if (request.nextUrl.pathname.startsWith("/panel")) {
        const rol = (auth?.user as { rol?: Rol } | undefined)?.rol;
        return Boolean(auth?.user) && rol !== undefined && rol !== "PUBLICO";
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        const u = user as { rol: Rol; organizacionId: string | null };
        token.rol = u.rol;
        token.organizacionId = u.organizacionId;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.rol = token.rol as Rol;
      session.user.organizacionId = (token.organizacionId as string | null) ?? null;
      return session;
    },
  },
} satisfies NextAuthConfig;
