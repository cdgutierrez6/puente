"use server";

import { revalidatePath } from "next/cache";
import type { Rol } from "@prisma/client";
import { auth, signOut } from "@/lib/auth";
import {
  reclamarItem,
  liberarItem,
  completarItem,
  verificarCaso,
  descartarItem,
  marcarEnProgreso,
  CoordinacionError,
  type EstadoDescarte,
} from "@/core/coordinacion/servicio";
import { computarIndicesZona } from "@/core/zones/computo";

/**
 * Server actions del panel. AUTORIZACIÓN FALLA CERRADO: se exige sesión y un rol mínimo
 * (PUBLICO nunca opera el panel). El ownership de los reclamos se comprueba en el servicio.
 */

const RANGO: Record<Rol, number> = { PUBLICO: 0, VOLUNTARIO: 1, COORDINADOR: 2, ADMIN: 3 };

async function requerirSesion(rolMin: Rol = "VOLUNTARIO") {
  const session = await auth();
  if (!session?.user?.id) throw new Error("No autorizado");
  // Falla CERRADO: un rol desconocido/ausente (JWT viejo o malformado) no pasa.
  // `undefined < n` es false en JS → hay que chequear el undefined explícitamente.
  const rango = RANGO[session.user.rol];
  if (rango === undefined || rango < RANGO[rolMin]) throw new Error("Rol insuficiente");
  return session.user;
}

export async function verificarCasoAccion(formData: FormData) {
  const user = await requerirSesion("COORDINADOR");
  await verificarCaso(String(formData.get("casoId")), user.id);
  revalidatePath("/panel");
}

export async function reclamarAccion(formData: FormData) {
  const user = await requerirSesion("VOLUNTARIO");
  const itemId = String(formData.get("itemId"));
  try {
    await reclamarItem({
      itemId,
      reclamantePor: user.organizacionId ? "ORGANIZACION" : "VOLUNTARIO",
      organizacionId: user.organizacionId,
      usuarioId: user.id,
    });
  } catch (err) {
    // Solo ignoramos el conflicto ESPERADO (ya lo tomó otro / no disponible): la vista
    // revalidada mostrará el estado real. Cualquier otro fallo se registra y se propaga.
    if (
      !(err instanceof CoordinacionError) ||
      (err.codigo !== "YA_RECLAMADO" && err.codigo !== "ITEM_NO_DISPONIBLE")
    ) {
      console.error("[reclamarAccion] error inesperado:", err instanceof Error ? err.message : "desconocido");
      throw err;
    }
  }
  revalidatePath("/panel");
}

export async function liberarAccion(formData: FormData) {
  const user = await requerirSesion("VOLUNTARIO");
  const reclamoId = String(formData.get("reclamoId"));
  const notas = (formData.get("notas") as string) || null;
  await liberarItem(reclamoId, notas, {
    usuarioId: user.id,
    organizacionId: user.organizacionId,
    rol: user.rol,
  });
  revalidatePath("/panel");
}

export async function completarAccion(formData: FormData) {
  const user = await requerirSesion("VOLUNTARIO");
  const reclamoId = String(formData.get("reclamoId"));
  await completarItem(reclamoId, {
    usuarioId: user.id,
    organizacionId: user.organizacionId,
    rol: user.rol,
  });
  revalidatePath("/panel");
}

const ESTADOS_DESCARTE: EstadoDescarte[] = ["DUPLICADO", "FUERA_ALCANCE", "YA_NO_NECESARIO", "HECHO_POR_OTROS"];

export async function descartarAccion(formData: FormData) {
  const user = await requerirSesion("VOLUNTARIO");
  const itemId = String(formData.get("itemId"));
  const estado = String(formData.get("estado"));
  if (!ESTADOS_DESCARTE.includes(estado as EstadoDescarte)) throw new Error("Estado de descarte inválido");
  await descartarItem(itemId, estado as EstadoDescarte, {
    usuarioId: user.id,
    organizacionId: user.organizacionId,
    rol: user.rol,
  });
  revalidatePath("/panel");
}

export async function enProgresoAccion(formData: FormData) {
  const user = await requerirSesion("VOLUNTARIO");
  await marcarEnProgreso(String(formData.get("reclamoId")), {
    usuarioId: user.id,
    organizacionId: user.organizacionId,
    rol: user.rol,
  });
  revalidatePath("/panel");
}

export async function computarZonasAccion() {
  await requerirSesion("VOLUNTARIO");
  await computarIndicesZona();
  revalidatePath("/panel/zonas");
}

export async function salirAccion() {
  await signOut({ redirectTo: "/ingresar" });
}
