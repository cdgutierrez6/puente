import { registroOrgSchema } from "@/core/organizaciones/schema";
import { registrarOrganizacion, RegistroError } from "@/core/organizaciones/registro";
import { chequearLimite } from "@/lib/ratelimit";
import { ipDe } from "@/lib/ip";

/**
 * POST /api/organizaciones — registro self-service de una organización. Superficie pública:
 * rate-limit, validación estricta, errores genéricos. La org queda pendiente de aprobación.
 */
export async function POST(req: Request) {
  const limite = chequearLimite(`registro-org:${ipDe(req)}`, 8, 10 * 60_000);
  if (!limite.permitido) {
    return Response.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 });
  }

  const parsed = registroOrgSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const errores = parsed.error.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message }));
    return Response.json({ error: "Datos inválidos", errores }, { status: 400 });
  }

  try {
    const { organizacionId } = await registrarOrganizacion(parsed.data);
    return Response.json({ data: { organizacionId } }, { status: 201 });
  } catch (err) {
    if (err instanceof RegistroError) {
      return Response.json({ error: err.message, codigo: err.codigo }, { status: 409 });
    }
    console.error("[POST /api/organizaciones] error:", err instanceof Error ? err.message : "desconocido");
    return Response.json({ error: "No se pudo completar el registro." }, { status: 500 });
  }
}
