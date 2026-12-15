import { registroOrgSchema } from "@/core/organizaciones/schema";
import { registrarOrganizacion, RegistroError } from "@/core/organizaciones/registro";
import { consumirLimite, respuestaLimite } from "@/lib/ratelimit";
import { log } from "@/lib/log";
import { ipDe } from "@/lib/ip";

/**
 * POST /api/organizaciones — registro self-service de una organización. Superficie pública:
 * rate-limit, validación estricta, errores genéricos. La org queda pendiente de aprobación.
 */
export async function POST(req: Request) {
  // Falla cerrado: el registro hashea con argon2 (caro) y crea cuentas; sin límite es un vector de abuso.
  const limite = await consumirLimite({
    clave: `registro-org:${ipDe(req)}`,
    maximo: 8,
    ventanaMs: 10 * 60_000,
    alFallar: "cerrar",
    ambito: "registro-org",
  });
  if (!limite.permitido) return respuestaLimite(limite, "Demasiados intentos. Intenta más tarde.");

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
    log.conPeticion(req).error("organizaciones.registro_error", { err });
    return Response.json({ error: "No se pudo completar el registro." }, { status: 500 });
  }
}
