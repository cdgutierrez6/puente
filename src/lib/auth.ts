import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { prisma } from "./db";
import { hashearPassword, verificarPassword } from "./password";
import { emailNormalizadoSchema } from "@/core/organizaciones/schema";
import { ipDe } from "./ip";
import { consumirLimite } from "./ratelimit";

/**
 * Instancia COMPLETA de Auth.js (runtime Node): añade el proveedor de credenciales —que usa
 * argon2— sobre la config base edge-safe. Se usa en el route handler y en las server actions.
 */
const credencialesSchema = z.object({
  email: emailNormalizadoSchema,
  password: z.string().min(1),
});

const LOGIN_POR_IP = { maximo: 30, ventanaMs: 5 * 60_000 };
const LOGIN_POR_EMAIL = { maximo: 10, ventanaMs: 5 * 60_000 };

async function cupoDeLoginDisponible(email: string, request: Request): Promise<boolean> {
  const porIp = await consumirLimite({
    ...LOGIN_POR_IP,
    clave: `login:ip:${ipDe(request)}`,
    alFallar: "cerrar",
    ambito: "login-ip",
  });
  if (!porIp.permitido) return false;

  const porEmail = await consumirLimite({
    ...LOGIN_POR_EMAIL,
    clave: `login:email:${email}`,
    alFallar: "cerrar",
    ambito: "login-email",
  });
  return porEmail.permitido;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (credenciales, request) => {
        const parsed = credencialesSchema.safeParse(credenciales);
        if (!parsed.success) return null;

        // Rate-limit doble y distribuido: por IP (frena a un atacante que prueba muchas cuentas) y
        // por email (frena a muchos que prueban una cuenta). Falla CERRADO: si el limitador no
        // responde, nadie inicia sesión; es preferible a dejar la fuerza bruta sin freno.
        // La IP se consume primero: una IP ya bloqueada no debe seguir gastando el cupo del email.
        if (!(await cupoDeLoginDisponible(parsed.data.email, request))) return null;

        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });

        // Anti-timing: si el usuario no existe, igualamos el costo corriendo argon2 igual, para
        // no filtrar por latencia qué correos están registrados.
        if (!user?.passwordHash) {
          await hashearPassword(parsed.data.password);
          return null;
        }

        const ok = await verificarPassword(user.passwordHash, parsed.data.password);
        if (!ok) return null;

        // Cuenta suspendida: no se emite token nuevo. Se comprueba DESPUÉS de verificar la clave
        // para que quien no la conoce no pueda distinguir "suspendida" de "clave errónea" (ni por
        // respuesta ni por latencia). Los tokens ya emitidos los frena `usuarioVigente` en cada uso.
        if (user.suspendidoEn) return null;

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
