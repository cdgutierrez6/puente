import type { Rol } from "@prisma/client";
import type { DefaultSession } from "next-auth";

/** Extiende la sesión/JWT de Auth.js con el rol y la organización del usuario. */
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      rol: Rol;
      organizacionId: string | null;
    } & DefaultSession["user"];
  }
  interface User {
    rol: Rol;
    organizacionId: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    rol: Rol;
    organizacionId: string | null;
  }
}
