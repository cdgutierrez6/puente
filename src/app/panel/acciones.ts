"use server";

import { revalidatePath } from "next/cache";
import { auth, signOut } from "@/lib/auth";
import { reclamarItem, liberarItem, completarItem, verificarCaso } from "@/core/coordinacion/servicio";

/**
 * Server actions del panel de coordinación. Todas exigen sesión; algunas exigen rol.
 * El reclamo/liberación/verificación mutan y revalidan la vista.
 */

async function requerirSesion() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("No autorizado");
  return session.user;
}

export async function verificarCasoAccion(formData: FormData) {
  const user = await requerirSesion();
  if (user.rol !== "COORDINADOR" && user.rol !== "ADMIN") throw new Error("Solo coordinadores verifican");
  const casoId = String(formData.get("casoId"));
  await verificarCaso(casoId, user.id);
  revalidatePath("/panel");
}

export async function reclamarAccion(formData: FormData) {
  const user = await requerirSesion();
  const itemId = String(formData.get("itemId"));
  try {
    await reclamarItem({
      itemId,
      reclamantePor: user.organizacionId ? "ORGANIZACION" : "VOLUNTARIO",
      organizacionId: user.organizacionId,
      usuarioId: user.id,
    });
  } catch {
    // YA_RECLAMADO u otro → la vista revalidada mostrará el estado real; no rompemos la UI.
  }
  revalidatePath("/panel");
}

export async function liberarAccion(formData: FormData) {
  await requerirSesion();
  const reclamoId = String(formData.get("reclamoId"));
  const notas = (formData.get("notas") as string) || null;
  await liberarItem(reclamoId, notas);
  revalidatePath("/panel");
}

export async function completarAccion(formData: FormData) {
  await requerirSesion();
  const reclamoId = String(formData.get("reclamoId"));
  await completarItem(reclamoId);
  revalidatePath("/panel");
}

export async function salirAccion() {
  await signOut({ redirectTo: "/ingresar" });
}
