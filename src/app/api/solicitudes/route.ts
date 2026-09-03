import { solicitudSchema } from "@/core/intake/schema";
import { registrarSolicitud, IntakeError } from "@/core/intake/servicio";
import { chequearLimite } from "@/lib/ratelimit";

/**
 * POST /api/solicitudes — recibe una solicitud de ayuda, la clasifica y la persiste.
 * Superficie PÚBLICA: rate-limit best-effort, validación estricta en el borde, errores
 * genéricos al cliente (detalle solo en logs, sin PII). Nunca serializa PII.
 */

const LIMITE_MAX = 20;
const LIMITE_VENTANA_MS = 5 * 60_000;

/** Clave de idempotencia: opaca y acotada (evita claves gigantes que inflen la tabla). */
const RE_IDEMPOTENCY = /^[A-Za-z0-9._:-]{8,128}$/;

/**
 * IP para el rate-limit. NO es un control de seguridad fuerte: `x-forwarded-for` es
 * spoofeable si no hay un proxy de confianza que lo fije. Preferimos `x-real-ip` (lo pone
 * NUESTRO edge) y, si solo hay XFF, tomamos el hop MÁS A LA DERECHA (el más cercano a
 * nosotros), no el del cliente. El control real (Redis + IP del edge) es deuda F5.
 */
function ipDe(req: Request): string {
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const hops = fwd.split(",").map((s) => s.trim()).filter(Boolean);
    if (hops.length) return hops[hops.length - 1]!;
  }
  return "desconocida";
}

export async function POST(req: Request) {
  const ip = ipDe(req);

  const limite = chequearLimite(`intake:${ip}`, LIMITE_MAX, LIMITE_VENTANA_MS);
  if (!limite.permitido) {
    return Response.json(
      { error: "Demasiadas solicitudes. Intenta de nuevo en unos minutos." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil((limite.reinicioEn - Date.now()) / 1000)) },
      },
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
    const errores = parsed.error.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message }));
    return Response.json({ error: "Datos inválidos", errores }, { status: 400 });
  }

  // Idempotency-Key opcional pero, si viene, debe ser válida (evita basura en la tabla).
  const rawKey = req.headers.get("Idempotency-Key");
  if (rawKey !== null && !RE_IDEMPOTENCY.test(rawKey)) {
    return Response.json({ error: "Idempotency-Key inválida." }, { status: 400 });
  }

  try {
    const resultado = await registrarSolicitud(parsed.data, { idempotencyKey: rawKey, ip });
    return Response.json({ data: resultado }, { status: resultado.idempotente ? 200 : 201 });
  } catch (err) {
    if (err instanceof IntakeError) {
      const status =
        err.codigo === "MUNICIPIO_INVALIDO" ? 422 : err.codigo === "CLAVE_REUSADA" ? 409 : 503;
      return Response.json({ error: err.message, codigo: err.codigo }, { status });
    }
    // Error inesperado: log SOLO del mensaje (nunca el objeto crudo → puede traer PII de filas).
    console.error(
      "[POST /api/solicitudes] error inesperado:",
      err instanceof Error ? err.message : "desconocido",
    );
    return Response.json({ error: "Error interno al registrar la solicitud." }, { status: 500 });
  }
}
