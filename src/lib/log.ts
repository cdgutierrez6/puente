/**
 * Logger estructurado (una línea JSON por evento) sin dependencias.
 *
 * Por qué existe: en Vercel stdout es el único canal de observabilidad, y puente maneja PII de
 * personas en emergencia. Un `console.error(err)` puede volcar el mensaje de un error de Prisma
 * con valores de la fila. Este módulo hace que lo seguro sea lo fácil: las claves sensibles se
 * redactan SIEMPRE y los errores se reducen a {name, code}, nunca message ni stack.
 *
 * El invariante "estas claves nunca salen" lo prueba `__tests__/log.test.ts`.
 */

export type NivelLog = "info" | "warn" | "error";

export type CamposLog = Record<string, unknown>;

/** Destino de las líneas. Inyectable para tests; en runtime escribe a la consola de Node. */
export type DestinoLog = (nivel: NivelLog, linea: string) => void;

/**
 * Claves cuyo valor nunca se registra (comparación sin mayúsculas ni separadores).
 * Las cinco primeras son las que exige el plan; el resto son datos que en puente son PII
 * o credenciales y que un dev podría pasar por descuido.
 */
const CLAVES_SENSIBLES: ReadonlySet<string> = new Set(
  [
    "telefono",
    "cuerpo",
    "direccion",
    "nombre",
    "textoOriginal",
    "email",
    "correo",
    "password",
    "contrasena",
    "token",
    "authorization",
    "cookie",
    "ip",
    "latExacta",
    "lngExacta",
    "contactoNombre",
    "body",
  ].map(normalizarClave),
);

const CLAVES_ERROR: ReadonlySet<string> = new Set(["err", "error", "cause"].map(normalizarClave));

const REDACTADO = "[redactado]";
const OMITIDO = "[omitido]";
const PROFUNDIDAD_MAXIMA = 4;

function normalizarClave(clave: string): string {
  // NFD + quitar diacríticos: "Teléfono" y "dirección" deben caer en la misma clave que sin tilde.
  return clave.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Reduce un error a lo que es seguro y útil para diagnosticar: tipo y código (p. ej. "P2002").
 * Se omiten `message` y `stack` a propósito: los errores de BD/validación incluyen valores.
 */
export function describirError(valor: unknown): { name: string; code?: string } {
  if (valor instanceof Error) {
    const code = (valor as { code?: unknown }).code;
    return typeof code === "string" ? { name: valor.name, code } : { name: valor.name };
  }
  return { name: "NoError" };
}

function limpiar(valor: unknown, profundidad: number, vistos: WeakSet<object>): unknown {
  if (valor === null || typeof valor === "number" || typeof valor === "boolean") return valor;
  if (typeof valor === "string") return valor;
  if (valor === undefined) return undefined;
  if (valor instanceof Error) return describirError(valor);
  if (typeof valor !== "object") return OMITIDO; // function, symbol, bigint

  if (profundidad >= PROFUNDIDAD_MAXIMA || vistos.has(valor)) return OMITIDO;
  vistos.add(valor);

  if (Array.isArray(valor)) return valor.map((v) => limpiar(v, profundidad + 1, vistos));
  if (valor instanceof Date) return valor.toISOString();
  return limpiarCampos(valor as CamposLog, profundidad + 1, vistos);
}

function limpiarCampos(campos: CamposLog, profundidad: number, vistos: WeakSet<object>): CamposLog {
  const salida: CamposLog = {};
  for (const [clave, valor] of Object.entries(campos)) {
    const norm = normalizarClave(clave);
    if (CLAVES_SENSIBLES.has(norm)) {
      salida[clave] = REDACTADO;
    } else if (CLAVES_ERROR.has(norm)) {
      // Un "err" que no es Error (string con el mensaje, objeto arbitrario) podría contener PII.
      salida[clave] = valor instanceof Error ? describirError(valor) : OMITIDO;
    } else {
      salida[clave] = limpiar(valor, profundidad, vistos);
    }
  }
  return salida;
}

/** Id de correlación de Vercel para la petición; `undefined` fuera de Vercel o sin petición. */
export function requestIdDe(req?: Request): string | undefined {
  return req?.headers.get("x-vercel-id") ?? undefined;
}

export interface Logger {
  info(evento: string, campos?: CamposLog): void;
  warn(evento: string, campos?: CamposLog): void;
  error(evento: string, campos?: CamposLog): void;
  /** Logger que añade `requestId` (x-vercel-id) a cada línea; úsalo al inicio de un handler. */
  conPeticion(req: Request): Logger;
}

const destinoConsola: DestinoLog = (nivel, linea) => {
  // Un solo punto del código base que toca console: el resto debe pasar por este módulo.
  if (nivel === "error") console.error(linea);
  else if (nivel === "warn") console.warn(linea);
  else console.log(linea);
};

export function crearLogger(
  destino: DestinoLog = destinoConsola,
  base: CamposLog = {},
): Logger {
  function emitir(nivel: NivelLog, evento: string, campos: CamposLog = {}): void {
    try {
      const linea = {
        // Los campos del llamador van primero: nivel/evento/ts no se pueden pisar.
        ...limpiarCampos({ ...base, ...campos }, 0, new WeakSet()),
        nivel,
        evento,
        ts: new Date().toISOString(),
      };
      destino(nivel, JSON.stringify(linea));
    } catch {
      // Registrar nunca debe romper la petición que se intenta registrar.
      try {
        destino("error", JSON.stringify({ nivel: "error", evento: "log.fallo", original: evento }));
      } catch {
        /* sin más recursos */
      }
    }
  }

  return {
    info: (e, c) => emitir("info", e, c),
    warn: (e, c) => emitir("warn", e, c),
    error: (e, c) => emitir("error", e, c),
    conPeticion: (req) => {
      const requestId = requestIdDe(req);
      return crearLogger(destino, requestId ? { ...base, requestId } : base);
    },
  };
}

/** Logger de proceso. Los handlers deberían usar `log.conPeticion(req)`. */
export const log: Logger = crearLogger();
