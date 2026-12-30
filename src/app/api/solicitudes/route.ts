import { solicitudSchema } from "@/core/intake/schema";
import { registrarSolicitud, IntakeError, type CodigoIntake } from "@/core/intake/servicio";
import { consumirLimite, respuestaLimite } from "@/lib/ratelimit";
import { log } from "@/lib/log";
import { ipDe } from "@/lib/ip";
import { esModoDemo, recibeSolicitudesDeEjemplo } from "@/lib/modo";
import {
  CODIGO_SOLICITUD_NO_DISPONIBLE_EN_DEMO,
  MENSAJE_SOLICITUD_NO_DISPONIBLE_EN_DEMO,
} from "@/core/intake/demo";

/**
 * POST /api/solicitudes — recibe una solicitud de ayuda, la clasifica y la persiste.
 * Superficie PÚBLICA: rate-limit distribuido (falla cerrado), validación estricta en el borde, errores
 * genéricos al cliente (detalle solo en logs, sin PII). Nunca serializa PII.
 */

const LIMITE_MAX = 20;
const LIMITE_VENTANA_MS = 5 * 60_000;

/** Sin datos reales: tope de TODOS los visitantes juntos, para que no llenen el panel de ejemplo. */
const TOPE_FICTICIAS = 200;
/** Y de una sola IP, para que no agote ella sola el cupo de todos. */
const TOPE_FICTICIAS_IP = 30;
const TOPE_FICTICIAS_VENTANA_MS = 24 * 60 * 60_000;

/**
 * Clave de idempotencia: opaca y acotada (evita claves gigantes que inflen la tabla). El mínimo de
 * 22 caracteres (~128 bits en base64url; un UUID tiene 36) importa porque de la clave se DERIVA el
 * token de seguimiento: una clave corta o predecible haría adivinable el enlace de la víctima.
 */
const RE_IDEMPOTENCY = /^[A-Za-z0-9._:-]{22,128}$/;

const STATUS_POR_CODIGO: Record<CodigoIntake, number> = {
  MUNICIPIO_INVALIDO: 422,
  DATOS_PERSONALES_EN_DEMO: 422,
  CLAVE_REUSADA: 409,
  NO_INCIDENTE_ACTIVO: 503,
};

export async function POST(req: Request) {
  // SIN DATOS REALES y sin reinicio diario configurado: no se crea nada. Va PRIMERO —antes del límite,
  // del cuerpo y de la base— para que ni siquiera se lea lo escrito. Con el reinicio configurado se
  // reciben solicitudes ficticias y las guardas viven en el servicio (ADR-0010; route.demo.test.ts).
  if (esModoDemo() && !recibeSolicitudesDeEjemplo()) {
    return Response.json(
      { error: MENSAJE_SOLICITUD_NO_DISPONIBLE_EN_DEMO, codigo: CODIGO_SOLICITUD_NO_DISPONIBLE_EN_DEMO },
      { status: 403 },
    );
  }

  const ip = ipDe(req);

  const limite = await consumirLimite({
    clave: `intake:${ip}`,
    maximo: LIMITE_MAX,
    ventanaMs: LIMITE_VENTANA_MS,
    alFallar: "cerrar",
    ambito: "solicitudes",
  });
  if (!limite.permitido) {
    return respuestaLimite(limite, "Demasiadas solicitudes. Intenta de nuevo en unos minutos.");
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

  // Después de validar la forma: un cuerpo mal formado no gasta cupo. Lo que rechace después el
  // servicio (datos personales, municipio) y los reintentos sí lo gastan.
  if (esModoDemo()) {
    const propio = await consumirLimite({
      clave: `intake-ficticio:ip:${ip}`,
      maximo: TOPE_FICTICIAS_IP,
      ventanaMs: TOPE_FICTICIAS_VENTANA_MS,
      alFallar: "cerrar",
      ambito: "solicitudes-ficticias",
    });
    if (!propio.permitido) {
      return respuestaLimite(propio, "Alcanzaste el máximo de pruebas por hoy. No se guardó nada.");
    }
    const tope = await consumirLimite({
      clave: "intake-ficticio:global",
      maximo: TOPE_FICTICIAS,
      ventanaMs: TOPE_FICTICIAS_VENTANA_MS,
      alFallar: "cerrar",
      ambito: "solicitudes-ficticias",
    });
    if (!tope.permitido) {
      return respuestaLimite(tope, "Se alcanzó el máximo de pruebas por hoy. No se guardó nada.");
    }
  }

  try {
    const resultado = await registrarSolicitud(parsed.data, { idempotencyKey: rawKey, ip });
    return Response.json({ data: resultado }, { status: resultado.idempotente ? 200 : 201 });
  } catch (err) {
    if (err instanceof IntakeError) {
      const status = STATUS_POR_CODIGO[err.codigo];
      // `campos` solo trae nombre de campo y motivo (nunca el valor recibido): es seguro devolverlo.
      const cuerpo = err.campos.length
        ? { error: err.message, codigo: err.codigo, errores: err.campos }
        : { error: err.message, codigo: err.codigo };
      return Response.json(cuerpo, { status });
    }
    // Error inesperado: el logger reduce el error a {name, code} (nunca message → puede traer PII).
    log.conPeticion(req).error("solicitudes.error_inesperado", { err });
    return Response.json({ error: "Error interno al registrar la solicitud." }, { status: 500 });
  }
}
