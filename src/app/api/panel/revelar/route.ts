import { auth } from "@/lib/auth";
import { servicioRevelacion } from "@/core/privacy/reveal";
import { z } from "zod";

/**
 * POST /api/panel/revelar — revela el contacto de un caso al equipo que lo reclamó.
 * Protegido por sesión. Toda la lógica de gate + auditoría vive en core/privacy.
 */
const schema = z.object({
  casoId: z.string().uuid(),
  reclamoId: z.string().uuid(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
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
    ip: req.headers.get("x-real-ip"),
  });

  return Response.json({ data: resultado }, { status: resultado.ok ? 200 : 403 });
}
