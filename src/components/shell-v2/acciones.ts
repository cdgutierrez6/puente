"use server";

import { cookies } from "next/headers";
import { VIGENCIA_COOKIE_APARIENCIA_S, COOKIE_APARIENCIA, leerApariencia } from "./temas";

/**
 * Guarda la Apariencia elegida. Es una acción de servidor (formulario) y no código de cliente
 * para que el selector funcione sin JavaScript, que es lo que hay con mala señal.
 * Un valor ajeno se ignora sin escribir nada: la cookie solo puede contener una opción conocida.
 */
export async function fijarApariencia(formData: FormData): Promise<void> {
  const elegida = leerApariencia(formData.get("apariencia"));
  if (!elegida) return;
  (await cookies()).set(COOKIE_APARIENCIA, elegida, {
    path: "/",
    maxAge: VIGENCIA_COOKIE_APARIENCIA_S,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
