import { operadorVigente } from "@/lib/usuario-vigente";
import { servicioRevelacion } from "@/core/privacy/reveal";
import { z } from "zod";
import { consumirLimite, respuestaLimite } from "@/lib/ratelimit";
import { ipDe, IP_DESCONOCIDA } from "@/lib/ip";

/**
 * POST /api/panel/revelar — revela el contacto de un caso al equipo que lo reclamó.
 * Falla cerrado: exige operador VIGENTE (rol >= VOLUNTARIO leído de la BD, no del JWT: un suspendido
 * o degradado pierde acceso en la misma petición). La lógica de gate + auditoría vive en core.
 */
const schema = z.object({
  casoId: z.string().uuid(),
  reclamoId: z.string().uuid(),
});

/**
 * IP de auditoría: la MISMA función que el rate-limit (`ipDe`), para que ambos vean al mismo
 * cliente. Si no se pudo determinar se audita null, no un texto que parezca una IP.
 */
function ipAuditoria(req: Request): string | null {
  const ip = ipDe(req);
  return ip === IP_DESCONOCIDA ? null : ip;
}

/** Tope de transporte por usuario; el tope de negocio (cosecha de contactos) vive en core. */
const LIMITE_REVELAR = { maximo: 30, ventanaMs: 5 * 60_000 };

export async function POST(req: Request) {
  const usuario = await operadorVigente();
  if (!usuario) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  // Después de autenticar (el cupo es del usuario) y antes de validar o tocar la BD. Falla cerrado.
  const limite = await consumirLimite({
    ...LIMITE_REVELAR,
    clave: `revelar:${usuario.id}`,
    alFallar: "cerrar",
    ambito: "revelar",
  });
  if (!limite.permitido) return respuestaLimite(limite, "Demasiadas revelaciones. Espera un momento.");

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const resultado = await servicioRevelacion.revelarContacto({
    casoId: parsed.data.casoId,
    reclamoId: parsed.data.reclamoId,
    usuarioId: usuario.id,
    organizacionId: usuario.organizacionId,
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
