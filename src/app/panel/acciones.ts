"use server";

import { revalidatePath } from "next/cache";
import type { Rol } from "@prisma/client";
import { signOut } from "@/lib/auth";
import { sesionVigente, type UsuarioVigente } from "@/lib/usuario-vigente";
import { log } from "@/lib/log";
import {
  MENSAJE_ERROR_GENERICO,
  MENSAJE_ORG_NO_APROBADA,
  MENSAJE_ROL_INSUFICIENTE,
  MENSAJE_SIN_SESION,
} from "./mensajes-accion";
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
import {
  aprobarOrganizacion,
  revocarOrganizacion,
  AprobacionError,
  type NivelAprobado,
} from "@/core/organizaciones/aprobacion";
import { puedeOperar, rolSuficiente } from "@/core/organizaciones/permisos";
import { esModoDemo } from "@/lib/modo";

/**
 * Server actions del panel. AUTORIZACIÓN FALLA CERRADO: se exige sesión y un rol mínimo
 * (PUBLICO nunca opera el panel). La regla "quién puede operar" vive en core/organizaciones/permisos
 * (fuente única); el ownership de los reclamos se comprueba en el servicio.
 *
 * Rol, organización y suspensión se leen de la BD en CADA acción (`sesionVigente`), nunca del JWT:
 * un usuario suspendido o degradado pierde acceso en la misma petición.
 */

/** Lo que una acción devuelve a la UI. El error es SIEMPRE un texto pensado para mostrarse. */
export type ResultadoAccion = { ok: true } | { ok: false; error: string };


/**
 * Error cuyo mensaje es seguro mostrar tal cual. Cualquier OTRA excepción (Prisma, red, bug)
 * llega a la UI como `MENSAJE_ERROR_GENERICO`: `err.message` puede contener valores de filas o
 * estructura interna, y el detalle útil va al log, no al navegador.
 */
class ErrorDeAccion extends Error {}

async function requerirSesion(rolMin: Rol = "VOLUNTARIO"): Promise<UsuarioVigente> {
  const user = await sesionVigente();
  if (!user) throw new ErrorDeAccion(MENSAJE_SIN_SESION);
  // Falla CERRADO: un rol desconocido/ausente no pasa.
  if (!rolSuficiente(user.rol, rolMin)) throw new ErrorDeAccion(MENSAJE_ROL_INSUFICIENTE);
  return user;
}

/**
 * Exige sesión VOLUNTARIO+ Y que el actor pueda OPERAR (org aprobada, o rol privilegiado).
 * Gate único de "operar sobre el tablero" para TODA acción que reclame/mueva/cierre trabajo —
 * defensa en profundidad: no descansa en que revocar siempre libere los reclamos residuales.
 */
async function requerirOperador(): Promise<UsuarioVigente> {
  const user = await requerirSesion("VOLUNTARIO");
  if (!(await puedeOperar(user))) throw new ErrorDeAccion(MENSAJE_ORG_NO_APROBADA);
  return user;
}

/**
 * Corre el cuerpo de una acción y lo traduce a `ResultadoAccion`. Único punto donde se decide qué
 * error llega a la UI. `revalidar` solo se ejecuta si la acción salió bien.
 */
async function ejecutar(nombre: string, revalidar: string, cuerpo: () => Promise<void>): Promise<ResultadoAccion> {
  try {
    await cuerpo();
  } catch (err) {
    if (err instanceof ErrorDeAccion || err instanceof AprobacionError) {
      return { ok: false, error: err.message };
    }
    log.error("panel.accion_fallo", { accion: nombre, err });
    return { ok: false, error: MENSAJE_ERROR_GENERICO };
  }
  revalidatePath(revalidar);
  return { ok: true };
}

const ctxDe = (user: UsuarioVigente) => ({
  usuarioId: user.id,
  organizacionId: user.organizacionId,
  rol: user.rol,
});

export async function verificarCasoConResultado(formData: FormData): Promise<ResultadoAccion> {
  return ejecutar("verificarCaso", "/panel", async () => {
    const user = await requerirSesion("COORDINADOR");
    await verificarCaso(String(formData.get("casoId")), user.id);
  });
}

export async function reclamarConResultado(formData: FormData): Promise<ResultadoAccion> {
  return ejecutar("reclamar", "/panel", async () => {
    const user = await requerirOperador();
    try {
      await reclamarItem({
        itemId: String(formData.get("itemId")),
        reclamantePor: user.organizacionId ? "ORGANIZACION" : "VOLUNTARIO",
        organizacionId: user.organizacionId,
        usuarioId: user.id,
      });
    } catch (err) {
      // Solo se ignora el conflicto ESPERADO (ya lo tomó otro / no disponible): la vista
      // revalidada mostrará el estado real. Cualquier otro fallo se propaga a `ejecutar`.
      const esperado =
        err instanceof CoordinacionError && (err.codigo === "YA_RECLAMADO" || err.codigo === "ITEM_NO_DISPONIBLE");
      if (!esperado) throw err;
    }
  });
}

export async function liberarConResultado(formData: FormData): Promise<ResultadoAccion> {
  return ejecutar("liberar", "/panel", async () => {
    const user = await requerirOperador();
    // Sin datos reales no se guarda: es texto libre de un anónimo y ninguna pantalla lo pide.
    const notas = esModoDemo() ? null : (formData.get("notas") as string) || null;
    await liberarItem(String(formData.get("reclamoId")), notas, ctxDe(user));
  });
}

export async function completarConResultado(formData: FormData): Promise<ResultadoAccion> {
  return ejecutar("completar", "/panel", async () => {
    const user = await requerirOperador();
    await completarItem(String(formData.get("reclamoId")), ctxDe(user));
  });
}

const ESTADOS_DESCARTE: EstadoDescarte[] = ["DUPLICADO", "FUERA_ALCANCE", "YA_NO_NECESARIO", "HECHO_POR_OTROS"];

export async function descartarConResultado(formData: FormData): Promise<ResultadoAccion> {
  return ejecutar("descartar", "/panel", async () => {
    const user = await requerirOperador();
    const estado = String(formData.get("estado"));
    if (!ESTADOS_DESCARTE.includes(estado as EstadoDescarte)) throw new ErrorDeAccion("Estado de descarte inválido.");
    await descartarItem(String(formData.get("itemId")), estado as EstadoDescarte, ctxDe(user));
  });
}

export async function enProgresoConResultado(formData: FormData): Promise<ResultadoAccion> {
  return ejecutar("enProgreso", "/panel", async () => {
    const user = await requerirOperador();
    await marcarEnProgreso(String(formData.get("reclamoId")), ctxDe(user));
  });
}

/**
 * Recalcula los índices de zona. Exige COORDINADOR: es un cómputo global que cualquier
 * voluntario (incluso de una org aún pendiente) podría disparar en bucle para cargar la BD.
 */
export async function computarZonasConResultado(): Promise<ResultadoAccion> {
  return ejecutar("computarZonas", "/panel/zonas", async () => {
    await requerirSesion("COORDINADOR");
    await computarIndicesZona();
  });
}

export async function aprobarOrgConResultado(formData: FormData): Promise<ResultadoAccion> {
  return ejecutar("aprobarOrg", "/panel/organizaciones", async () => {
    const user = await requerirSesion("COORDINADOR");
    const nivel = String(formData.get("nivel"));
    if (nivel !== "BASICA" && nivel !== "VERIFICADA_ALTA") throw new ErrorDeAccion("Nivel inválido.");
    // actorId activa la separación de funciones (no auto-aprobarse) y deja constancia del autor.
    await aprobarOrganizacion(String(formData.get("orgId")), nivel as NivelAprobado, { actorId: user.id });
  });
}

export async function revocarOrgConResultado(formData: FormData): Promise<ResultadoAccion> {
  return ejecutar("revocarOrg", "/panel/organizaciones", async () => {
    const user = await requerirSesion("COORDINADOR");
    await revocarOrganizacion(String(formData.get("orgId")), { actorId: user.id });
  });
}


/**
 * Variantes `*Accion` para `<form action={…}>` directo: React exige `void | Promise<void>`, así que
 * un fallo se LANZA (llega al error boundary, con mensaje ya genérico) en vez de devolverse. Las
 * pantallas que quieran mostrar el error en línea usan `*ConResultado` (p. ej. con useActionState).
 * Misma lógica: solo cambia cómo sale el resultado.
 */
async function lanzarSiFalla(r: ResultadoAccion): Promise<void> {
  if (!r.ok) throw new Error(r.error);
}

export async function verificarCasoAccion(formData: FormData): Promise<void> {
  await lanzarSiFalla(await verificarCasoConResultado(formData));
}

export async function reclamarAccion(formData: FormData): Promise<void> {
  await lanzarSiFalla(await reclamarConResultado(formData));
}

export async function liberarAccion(formData: FormData): Promise<void> {
  await lanzarSiFalla(await liberarConResultado(formData));
}

export async function completarAccion(formData: FormData): Promise<void> {
  await lanzarSiFalla(await completarConResultado(formData));
}

export async function descartarAccion(formData: FormData): Promise<void> {
  await lanzarSiFalla(await descartarConResultado(formData));
}

export async function enProgresoAccion(formData: FormData): Promise<void> {
  await lanzarSiFalla(await enProgresoConResultado(formData));
}

export async function aprobarOrgAccion(formData: FormData): Promise<void> {
  await lanzarSiFalla(await aprobarOrgConResultado(formData));
}

export async function revocarOrgAccion(formData: FormData): Promise<void> {
  await lanzarSiFalla(await revocarOrgConResultado(formData));
}

export async function computarZonasAccion(): Promise<void> {
  await lanzarSiFalla(await computarZonasConResultado());
}

export async function salirAccion() {
  await signOut({ redirectTo: "/ingresar" });
}
