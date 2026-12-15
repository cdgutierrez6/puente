import { log } from "./log";
import { acotarClave } from "./ratelimit-claves";

/**
 * Limitador de tasa de ventana fija detrás de un PUERTO asíncrono.
 *
 * Por qué un puerto: en serverless cada lambda tiene su propia memoria, así que un `Map` en
 * proceso no limita nada de verdad. El adaptador de producción vive en Postgres
 * (`ratelimit-pg.ts`, contador atómico compartido por todas las instancias); el de memoria queda
 * para tests y desarrollo local, donde hay un solo proceso. Ambos cumplen el mismo contrato, que
 * `__tests__/ratelimit.contrato.test.ts` ejecuta contra los dos.
 */

export interface ResultadoLimite {
  permitido: boolean;
  restantes: number;
  /** Epoch ms en que se reinicia la ventana. */
  reinicioEn: number;
  /**
   * true si el limitador FALLÓ y el resultado es la política de respaldo (no un conteo real).
   * Permite a la ruta distinguir "demasiadas solicitudes" (429) de "no puedo verificar" (503).
   */
  indisponible?: boolean;
}

export interface LimitadorTasa {
  /** Cuenta una petición contra `clave` y dice si cabe en `maximo` por `ventanaMs`. */
  consumir(clave: string, maximo: number, ventanaMs: number): Promise<ResultadoLimite>;
}

/** Qué hacer si el limitador no responde: cerrar (denegar) o abrir (dejar pasar y registrar). */
export type PoliticaFallo = "cerrar" | "abrir";

// ---------------------------------------------------------------------------------------------
// Adaptador en memoria
// ---------------------------------------------------------------------------------------------

interface Ventana {
  conteo: number;
  reinicioEn: number;
}

/** Cada cuántas llamadas se barren las ventanas vencidas (determinista, sin Math.random). */
const PURGA_CADA_N_LLAMADAS = 200;

export class LimitadorMemoria implements LimitadorTasa {
  private readonly ventanas = new Map<string, Ventana>();
  private llamadas = 0;

  /** `ahora` es inyectable para probar el paso del tiempo sin esperar. */
  constructor(private readonly ahora: () => number = Date.now) {}

  async consumir(clave: string, maximo: number, ventanaMs: number): Promise<ResultadoLimite> {
    const ahora = this.ahora();
    if (++this.llamadas % PURGA_CADA_N_LLAMADAS === 0) this.purgarVencidas(ahora);

    const actual = this.ventanas.get(clave);
    if (!actual || actual.reinicioEn <= ahora) {
      const reinicioEn = ahora + ventanaMs;
      this.ventanas.set(clave, { conteo: 1, reinicioEn });
      return { permitido: maximo >= 1, restantes: Math.max(0, maximo - 1), reinicioEn };
    }

    // Se sigue contando por encima del máximo, igual que el adaptador Postgres, para que ambos
    // devuelvan lo mismo bajo el contrato.
    actual.conteo += 1;
    return {
      permitido: actual.conteo <= maximo,
      restantes: Math.max(0, maximo - actual.conteo),
      reinicioEn: actual.reinicioEn,
    };
  }

  private purgarVencidas(ahora: number): void {
    for (const [clave, v] of this.ventanas) {
      if (v.reinicioEn <= ahora) this.ventanas.delete(clave);
    }
  }

  /** Solo tests. */
  vaciar(): void {
    this.ventanas.clear();
  }
}

// ---------------------------------------------------------------------------------------------
// Limitador por defecto (según entorno) y política de fallo
// ---------------------------------------------------------------------------------------------

/**
 * Memoria compartida por el proceso en dev/test. Es un singleton de módulo a propósito: los
 * llamadores no reciben el limitador por parámetro (son route handlers), y los tests lo vacían
 * con `_resetLimites()`.
 */
const memoriaPorDefecto = new LimitadorMemoria();

let limitadorInyectado: LimitadorTasa | null = null;
let limitadorProduccion: Promise<LimitadorTasa> | null = null;

/**
 * En producción el adaptador Postgres se carga bajo demanda: importar `db` valida el entorno y
 * abre el cliente, y no queremos que importar este módulo (p. ej. en un test) tenga ese efecto.
 */
async function resolverLimitador(): Promise<LimitadorTasa> {
  if (limitadorInyectado) return limitadorInyectado;
  if (process.env.NODE_ENV !== "production") return memoriaPorDefecto;

  limitadorProduccion ??= (async () => {
    const [{ prisma }, { crearLimitadorPostgres }] = await Promise.all([
      import("./db"),
      import("./ratelimit-pg"),
    ]);
    return crearLimitadorPostgres(prisma);
  })().catch((err) => {
    // No dejar la promesa rechazada cacheada: el siguiente intento debe poder recuperarse.
    limitadorProduccion = null;
    throw err;
  });
  return limitadorProduccion;
}

/** Tiempo sugerido al cliente para reintentar cuando el limitador no está disponible. */
const REINTENTO_INDISPONIBLE_MS = 10_000;

export interface OpcionesLimite {
  /**
   * Identificador del contador. Puede contener PII (IP, email): nunca se registra en logs.
   * Quien llama debe haber VALIDADO el formato de todo valor controlado por el cliente antes de
   * componerlo aquí (ver ratelimit-claves.ts); `consumirLimite` solo acota longitud/charset.
   */
  clave: string;
  maximo: number;
  ventanaMs: number;
  alFallar: PoliticaFallo;
  /** Etiqueta no sensible de la ruta para los logs, p. ej. "login" o "mapa". */
  ambito: string;
}

/**
 * Consume un cupo aplicando la política de fallo. Es lo que deben llamar las rutas: nunca lanza.
 *
 * Seguridad: si el limitador cae, "cerrar" deniega (un atacante no puede desactivar el límite
 * tumbando la BD) y "abrir" deja pasar y deja un error en el log (para superficies públicas de
 * solo lectura donde disponibilidad pesa más que el scraping).
 */
export async function consumirLimite(opciones: OpcionesLimite): Promise<ResultadoLimite> {
  const { clave, maximo, ventanaMs, alFallar, ambito } = opciones;
  try {
    return await (await resolverLimitador()).consumir(acotarClave(clave), maximo, ventanaMs);
  } catch (err) {
    log.error("ratelimit.fallo", { ambito, politica: alFallar, err });
    const reinicioEn = Date.now() + (alFallar === "cerrar" ? REINTENTO_INDISPONIBLE_MS : ventanaMs);
    return alFallar === "cerrar"
      ? { permitido: false, restantes: 0, reinicioEn, indisponible: true }
      : { permitido: true, restantes: maximo, reinicioEn, indisponible: true };
  }
}

/** Segundos para el header Retry-After (mínimo 1). */
export function segundosHastaReinicio(limite: ResultadoLimite, ahora: number = Date.now()): number {
  return Math.max(1, Math.ceil((limite.reinicioEn - ahora) / 1000));
}

/**
 * Respuesta de rechazo estándar: 429 si se superó el cupo, 503 si no se pudo verificar.
 * Ambas con Retry-After. Solo se llama cuando `limite.permitido` es false.
 */
export function respuestaLimite(limite: ResultadoLimite, mensaje429: string): Response {
  const headers = { "Retry-After": String(segundosHastaReinicio(limite)) };
  if (limite.indisponible) {
    return Response.json({ error: "Servicio temporalmente no disponible. Intenta de nuevo en un momento." }, { status: 503, headers });
  }
  return Response.json({ error: mensaje429 }, { status: 429, headers });
}

/** Solo tests: vacía la memoria por defecto. */
export function _resetLimites(): void {
  memoriaPorDefecto.vaciar();
}

/** Solo tests: reemplaza el limitador (p. ej. uno que falla). `null` restaura el de por defecto. */
export function _fijarLimitador(limitador: LimitadorTasa | null): void {
  limitadorInyectado = limitador;
}
