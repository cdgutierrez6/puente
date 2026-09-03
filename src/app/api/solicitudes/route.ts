import { solicitudSchema } from "@/core/intake/schema";
import { registrarSolicitud, IntakeError } from "@/core/intake/servicio";
import { chequearLimite } from "@/lib/ratelimit";

/**
 * POST /api/solicitudes — recibe una solicitud de ayuda, la clasifica y la persiste.
 * Superficie PÚBLICA: rate-limit, validación estricta en el borde, errores genéricos al cliente
 * (detalle solo en logs). Nunca serializa PII.
 */

const LIMITE_MAX = 20;
const LIMITE_VENTANA_MS = 5 * 60_000;

function ipDe(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "desconocida";
}

export async function POST(req: Request) {
  const ip = ipDe(req);

  const limite = chequearLimite(`intake:${ip}`, LIMITE_MAX, LIMITE_VENTANA_MS);
  if (!limite.permitido) {
    return Response.json(
      { error: "Demasiadas solicitudes. Intenta de nuevo en unos minutos." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((limite.reinicioEn - Date.now()) / 1000)) } },
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await req.json();
  } catch {
    return Response.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const parsed = solicitudSchema.safeParse(cuerpo);
  if (!parsed.success) {
    // Los mensajes de zod son accionables y sin datos internos → seguros de devolver.
    const errores = parsed.error.issues.map((i) => ({
      campo: i.path.join("."),
      mensaje: i.message,
    }));
    return Response.json({ error: "Datos inválidos", errores }, { status: 400 });
  }

  const idempotencyKey = req.headers.get("Idempotency-Key");

  try {
    const resultado = await registrarSolicitud(parsed.data, { idempotencyKey, ip });
    return Response.json({ data: resultado }, { status: resultado.idempotente ? 200 : 201 });
  } catch (err) {
    if (err instanceof IntakeError) {
      const status = err.codigo === "MUNICIPIO_INVALIDO" ? 422 : 503;
      return Response.json({ error: err.message, codigo: err.codigo }, { status });
    }
    // Error inesperado: log interno, mensaje genérico al cliente.
    console.error("[POST /api/solicitudes] error inesperado:", err);
    return Response.json({ error: "Error interno al registrar la solicitud." }, { status: 500 });
  }
}
