import { z } from "zod";
import { auth } from "@/lib/auth";
import { consumirLimite, respuestaLimite } from "@/lib/ratelimit";
import { servicioRelay } from "@/lib/relay";
import { CUERPO_MAX } from "@/core/relay/contract";

/**
 * POST /api/panel/relay/[sesionId] — la ORG dueña del hilo envía un mensaje a la víctima.
 * Falla cerrado: exige sesión (rol >= VOLUNTARIO). El gate de ownership + vigencia vive en el servicio.
 */
const schema = z.object({ cuerpo: z.string().min(1).max(CUERPO_MAX) });

export async function POST(req: Request, { params }: { params: Promise<{ sesionId: string }> }) {
  const { sesionId } = await params;
  const session = await auth();
  if (!session?.user?.id || session.user.rol === "PUBLICO") {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  // Tope por usuario, antes de validar o tocar la BD. Falla cerrado.
  const limite = await consumirLimite({
    clave: `relay-org:${session.user.id}`,
    maximo: 60,
    ventanaMs: 5 * 60_000,
    alFallar: "cerrar",
    ambito: "relay-org",
  });
  if (!limite.permitido) return respuestaLimite(limite, "Demasiados mensajes. Espera un momento.");

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Mensaje inválido" }, { status: 400 });

  const r = await servicioRelay.enviarMensajeOrg({
    sesionId,
    usuario: { id: session.user.id, rol: session.user.rol, organizacionId: session.user.organizacionId },
    cuerpo: parsed.data.cuerpo,
  });
  if (r.ok) return Response.json({ ok: true, mensajeId: r.mensajeId }, { status: 200 });

  const status = r.motivo === "NO_AUTORIZADO" ? 403 : r.motivo === "SIN_SESION" ? 404 : 409;
  return Response.json({ ok: false, motivo: r.motivo }, { status });
}
