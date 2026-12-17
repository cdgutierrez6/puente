import type { NextAuthConfig } from "next-auth";
import type { Rol } from "@prisma/client";

/**
 * Configuración BASE de Auth.js — EDGE-SAFE (sin argon2, sin Prisma, sin providers pesados).
 * La usa el middleware (runtime edge) para proteger rutas leyendo el JWT. El proveedor de
 * credenciales (que sí usa argon2) vive solo en auth.ts (runtime Node).
 */
/**
 * Vida del JWT. Corta a propósito: el token no se puede revocar, así que el daño de uno robado
 * está acotado por este tope; y la BD manda de todos modos sobre rol y suspensión
 * (ver `usuario-vigente.ts`). `updateAge` renueva la cookie como máximo una vez por hora, para
 * que quien trabaja activamente no sea expulsado a mitad de turno.
 */
export const SESION_MAX_AGE_SEGUNDOS = 10 * 60 * 60;
export const SESION_UPDATE_AGE_SEGUNDOS = 60 * 60;

export const authConfig = {
  session: {
    strategy: "jwt",
    maxAge: SESION_MAX_AGE_SEGUNDOS,
    updateAge: SESION_UPDATE_AGE_SEGUNDOS,
  },
  pages: { signIn: "/ingresar" },
  providers: [], // se añaden en auth.ts (Node)
  callbacks: {
    // Protección de rutas para el proxy: /panel exige sesión con rol >= VOLUNTARIO (PUBLICO no entra).
    // OJO: aquí (edge) el rol sale del JWT, que puede estar desfasado. Es solo la primera barrera;
    // la decisión real la toma `sesionVigente`/`operadorVigente` contra la BD en el layout, las
    // páginas, los guards, las acciones y las rutas (lo vigila src/test/invariantes/sesion-panel.test.ts).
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
