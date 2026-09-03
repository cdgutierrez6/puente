import { auth } from "@/lib/auth";
import { servicioRevelacion } from "@/core/privacy/reveal";
import { z } from "zod";

/**
 * POST /api/panel/revelar — revela el contacto de un caso al equipo que lo reclamó.
 * Falla cerrado: exige sesión con rol >= VOLUNTARIO. La lógica de gate + auditoría vive en core.
 */
const schema = z.object({
  casoId: z.string().uuid(),
  reclamoId: z.string().uuid(),
});

/** IP de auditoría desde una fuente de confianza del edge (x-real-ip), no del cliente. */
function ipAuditoria(req: Request): string | null {
  return req.headers.get("x-real-ip");
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.rol === "PUBLICO") {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const resultado = await servicioRevelacion.revelarContacto({
    casoId: parsed.data.casoId,
    reclamoId: parsed.data.reclamoId,
    usuarioId: session.user.id,
    organizacionId: session.user.organizacionId,
    ip: ipAuditoria(req),
  });

  if (resultado.ok) {
    return Response.json({ data: resultado }, { status: 200 });
  }

  // Código HTTP acorde al motivo (semántica correcta para clientes/monitoreo).
  const status =
    resultado.motivo === "LIMITE_COSECHA"
      ? 429
      : resultado.motivo === "PII_PURGADA"
        ? 410
        : 403;
  return Response.json({ data: resultado }, { status });
}
