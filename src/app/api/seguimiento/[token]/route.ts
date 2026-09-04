import { z } from "zod";
import { servicioRelay } from "@/lib/relay";
import { casoPorSeguimiento } from "@/core/relay/seguimiento";
import { chequearLimite } from "@/lib/ratelimit";
import { ipDe } from "@/lib/ip";
import { hashToken } from "@/lib/token";
import { CUERPO_MAX } from "@/core/relay/contract";

/**
 * POST /api/seguimiento/[token] — la VÍCTIMA (autenticada por su token de seguimiento) responde en
 * un hilo de relay de SU caso. Sin sesión de cuenta; el token → casoId es la credencial.
 * Rate-limit: PRIMARIO por token (cada víctima su propio bucket → en un albergue tras una IP/CGNAT
 * compartida no se bloquean entre sí) + un tope por IP generoso como anti-flood. El gate de que el
 * hilo pertenece a su caso + vigencia vive en el servicio.
 */
const schema = z.object({ sesionId: z.string().uuid(), cuerpo: z.string().min(1).max(CUERPO_MAX) });

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  // Anti-flood grueso por IP (alto: no debe alcanzar a un albergue lleno de víctimas legítimas).
  if (!chequearLimite(`relay-ip:${ipDe(req)}`, 300, 10 * 60_000).permitido) {
    return Response.json({ error: "Demasiados intentos. Espera un momento." }, { status: 429 });
  }
  // Límite JUSTO por conversación (el bucket es del token de esta víctima, no de la IP compartida).
  if (!chequearLimite(`relay-tok:${hashToken(token)}`, 30, 10 * 60_000).permitido) {
    return Response.json({ error: "Demasiados mensajes. Espera un momento." }, { status: 429 });
  }

  const caso = await casoPorSeguimiento(token);
  if (!caso) return Response.json({ error: "Enlace inválido o vencido" }, { status: 404 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Mensaje inválido" }, { status: 400 });

  const r = await servicioRelay.enviarMensajeVictima({
    casoId: caso.id,
    sesionId: parsed.data.sesionId,
    cuerpo: parsed.data.cuerpo,
  });
  if (r.ok) return Response.json({ ok: true, mensajeId: r.mensajeId }, { status: 200 });

  const status = r.motivo === "NO_AUTORIZADO" ? 403 : r.motivo === "SIN_SESION" ? 404 : 409;
  return Response.json({ ok: false, motivo: r.motivo }, { status });
}
