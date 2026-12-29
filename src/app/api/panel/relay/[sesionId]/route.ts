import { z } from "zod";
import { operadorVigente } from "@/lib/usuario-vigente";
import { consumirLimite, respuestaLimite } from "@/lib/ratelimit";
import { servicioRelay } from "@/lib/relay";
import { CUERPO_MAX } from "@/core/relay/contract";
import { MENSAJE_TEXTO_LIBRE_EN_DEMO } from "@/core/demo/guardias";
import { MENSAJE_SOLO_RESPUESTAS_DE_PRUEBA } from "@/core/demo/respuestas-ficticias";

/**
 * POST /api/panel/relay/[sesionId] — la ORG dueña del hilo envía un mensaje a la víctima.
 * Falla cerrado: exige operador VIGENTE (rol y suspensión leídos de la BD, no del JWT). El gate de ownership + vigencia vive en el servicio.
 */
const schema = z.object({ cuerpo: z.string().min(1).max(CUERPO_MAX) });

export async function POST(req: Request, { params }: { params: Promise<{ sesionId: string }> }) {
  const { sesionId } = await params;
  const usuario = await operadorVigente();
  if (!usuario) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  // Tope por usuario, antes de validar o tocar la BD. Falla cerrado.
  const limite = await consumirLimite({
    clave: `relay-org:${usuario.id}`,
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
    usuario: { id: usuario.id, rol: usuario.rol, organizacionId: usuario.organizacionId },
    cuerpo: parsed.data.cuerpo,
  });
  if (r.ok) return Response.json({ ok: true, mensajeId: r.mensajeId }, { status: 200 });

  if (r.motivo === "DATOS_PERSONALES_EN_DEMO") {
    // `error` es lo que muestra el compositor cuando no conoce el motivo; no incluye el texto recibido.
    return Response.json({ ok: false, motivo: r.motivo, error: MENSAJE_TEXTO_LIBRE_EN_DEMO }, { status: 422 });
  }
  if (r.motivo === "SOLO_RESPUESTAS_DE_PRUEBA") {
    return Response.json({ ok: false, motivo: r.motivo, error: MENSAJE_SOLO_RESPUESTAS_DE_PRUEBA }, { status: 422 });
  }
  const status = r.motivo === "NO_AUTORIZADO" ? 403 : r.motivo === "SIN_SESION" ? 404 : 409;
  return Response.json({ ok: false, motivo: r.motivo }, { status });
}
