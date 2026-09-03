import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { prisma } from "./db";
import { verificarPassword } from "./password";

/**
 * Instancia COMPLETA de Auth.js (runtime Node): añade el proveedor de credenciales —que usa
 * argon2— sobre la config base edge-safe. Se usa en el route handler y en las server actions.
 */
const credencialesSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (credenciales) => {
        const parsed = credencialesSchema.safeParse(credenciales);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
        if (!user?.passwordHash) return null;

        const ok = await verificarPassword(user.passwordHash, parsed.data.password);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.nombre,
          rol: user.rol,
          organizacionId: user.organizacionId,
        };
      },
    }),
  ],
});
