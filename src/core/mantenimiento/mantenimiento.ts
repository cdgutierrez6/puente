import type { PrismaClient } from "@prisma/client";
import { purgarPiiVencida } from "../privacy/purga";

/**
 * Mantenimiento periódico (lo dispara Vercel Cron vía GET /api/cron/purga).
 *
 * Por qué por lotes y con presupuesto de tiempo: una función serverless muere en `maxDuration`.
 * Una corrida que barriera todo de golpe podría morir a medias; en cambio cada lote es corto,
 * idempotente y reanudable: lo que no alcance hoy lo recoge la siguiente corrida, y `restantes`
 * lo hace visible en el log. Cada tarea avanza un lote por ronda (round-robin) para que una cola
 * enorme de una no deje sin barrer a las demás.
 *
 * Sin dependencias de `lib/`: el cliente Prisma llega inyectado y el log lo hace quien llama
 * (la ruta), así core/ no suma violaciones a la frontera core→lib.
 */

/** Lote de las tareas "pesadas" por fila (descifrado/purga de PII, relay, IP): pocas filas por ronda. */
export const TAMANO_LOTE = 50;
/**
 * Lote de las tareas de borrado masivo de filas baratas (rate_limit, idempotency_key). Con 50 por
 * ronda, un flood que deje 100 000 filas vencidas tardaría semanas en barrerse; el borrado es un
 * solo DELETE por rango (ver `borrarPorRango`), así que miles de filas caben de sobra en el
 * presupuesto de tiempo. El cuello de botella real sigue siendo `PRESUPUESTO_MS`, no este número.
 */
export const TAMANO_LOTE_MASIVO = 5_000;
/** Debe quedar por debajo de `maxDuration` de la ruta (lo verifica su test): deja margen al último lote. */
export const PRESUPUESTO_MS = 45_000;
export const HORAS_RETENCION_IDEMPOTENCIA = 48;
export const DIAS_RETENCION_IP_REVELACION = 90;

const MS_HORA = 3_600_000;
const MS_DIA = 24 * MS_HORA;

export type NombreTarea = "piiVencida" | "idempotencia" | "relayVencido" | "rateLimit" | "ipRevelaciones";

interface Tarea {
  nombre: NombreTarea;
  /** Lote por defecto de la tarea; `opciones.tamanoLote` lo sobreescribe para todas (tests). */
  lote: number;
  /** Procesa hasta `lote` filas y devuelve cuántas procesó (< lote ⇒ no queda más). */
  procesarLote(db: PrismaClient, ahora: Date, lote: number): Promise<number>;
  /** Cuántas filas siguen pendientes (para `restantes`). */
  pendientes(db: PrismaClient, ahora: Date): Promise<number>;
}

const hace = (ahora: Date, ms: number): Date => new Date(ahora.getTime() - ms);

/**
 * Borra hasta ~`lote` filas VENCIDAS con UN solo `DELETE ... WHERE campo <= frontera` (por rango),
 * en vez de leer `lote` claves y borrarlas con `IN (...)`.
 *
 * Cómo: se busca la fila número `lote` por orden de fecha (la "frontera") y se borra todo lo
 * vencido hasta ella. Si hay menos de `lote` vencidas no hay frontera y se borra todo lo vencido.
 * Reanudable: lo que no alcance queda vencido y la siguiente ronda/corrida parte de ahí. Las
 * fechas iguales a la frontera se borran juntas, así que un lote puede exceder `lote` por empates
 * (acotado por el ritmo de inserción; irrelevante frente a 5 000).
 *
 * La condición de vencimiento viaja en el DELETE (no solo en el SELECT de la frontera): si el
 * limitador reinició una ventana entre ambas consultas, esa fila ya no cumple y no se borra.
 */
async function borrarPorRango(opts: {
  /** Fecha de la fila `lote`-ésima entre las vencidas (orden ascendente), o null si hay menos. */
  frontera: () => Promise<Date | null>;
  borrarHasta: (hasta: Date | null) => Promise<{ count: number }>;
}): Promise<number> {
  const hasta = await opts.frontera();
  const { count } = await opts.borrarHasta(hasta);
  return count;
}

const TAREAS: readonly Tarea[] = [
  {
    nombre: "piiVencida",
    lote: TAMANO_LOTE,
    procesarLote: (db, ahora, lote) => purgarPiiVencida(db, ahora, { limite: lote }),
    pendientes: (db, ahora) => db.caso.count({ where: { caducaPiiAt: { lt: ahora }, piiPurgadoEn: null } }),
  },
  {
    nombre: "idempotencia",
    lote: TAMANO_LOTE_MASIVO,
    async procesarLote(db, ahora, lote) {
      const corte = hace(ahora, HORAS_RETENCION_IDEMPOTENCIA * MS_HORA);
      return borrarPorRango({
        frontera: async () => {
          const [f] = await db.idempotencyKey.findMany({
            where: { creadoEn: { lt: corte } },
            orderBy: { creadoEn: "asc" },
            select: { creadoEn: true },
            skip: lote - 1,
            take: 1,
          });
          return f?.creadoEn ?? null;
        },
        borrarHasta: (hasta) => db.idempotencyKey.deleteMany({ where: { creadoEn: hasta ? { lte: hasta } : { lt: corte } } }),
      });
    },
    pendientes: (db, ahora) =>
      db.idempotencyKey.count({ where: { creadoEn: { lt: hace(ahora, HORAS_RETENCION_IDEMPOTENCIA * MS_HORA) } } }),
  },
  {
    // Se EXPIRA, no se borra: el hilo es auditoría y sus mensajes ya se purgan con la PII del caso.
    // La vigencia se recalcula en el servidor, así que esto es solo orden del estado cacheado.
    nombre: "relayVencido",
    lote: TAMANO_LOTE,
    async procesarLote(db, ahora, lote) {
      const filas = await db.relaySession.findMany({
        where: { estado: "ABIERTA", expiraEn: { lt: ahora } },
        select: { id: true },
        take: lote,
      });
      if (filas.length === 0) return 0;
      const { count } = await db.relaySession.updateMany({
        where: { id: { in: filas.map((f) => f.id) }, estado: "ABIERTA" },
        data: { estado: "EXPIRADA", cerradaEn: ahora, motivoCierre: "Sesión vencida" },
      });
      return count;
    },
    pendientes: (db, ahora) => db.relaySession.count({ where: { estado: "ABIERTA", expiraEn: { lt: ahora } } }),
  },
  {
    nombre: "rateLimit",
    lote: TAMANO_LOTE_MASIVO,
    async procesarLote(db, ahora, lote) {
      return borrarPorRango({
        frontera: async () => {
          const [f] = await db.rateLimit.findMany({
            where: { reinicioEn: { lt: ahora } },
            orderBy: { reinicioEn: "asc" },
            select: { reinicioEn: true },
            skip: lote - 1,
            take: 1,
          });
          return f?.reinicioEn ?? null;
        },
        // `lte: hasta` ya implica < ahora (la frontera salió de filas vencidas), pero si una fila
        // se reinició entre el SELECT y el DELETE su `reinicioEn` pasó a ser futuro y queda fuera.
        borrarHasta: (hasta) => db.rateLimit.deleteMany({ where: { reinicioEn: hasta ? { lte: hasta } : { lt: ahora } } }),
      });
    },
    pendientes: (db, ahora) => db.rateLimit.count({ where: { reinicioEn: { lt: ahora } } }),
  },
  {
    // La IP sirve para auditar abusos recientes; pasados 90 días es un dato personal sin finalidad.
    // Se anonimiza la IP y se CONSERVA la fila (quién/qué/cuándo es la traza de auditoría).
    nombre: "ipRevelaciones",
    lote: TAMANO_LOTE,
    async procesarLote(db, ahora, lote) {
      const corte = hace(ahora, DIAS_RETENCION_IP_REVELACION * MS_DIA);
      const filas = await db.revelacionContacto.findMany({
        where: { ip: { not: null }, reveladoEn: { lt: corte } },
        select: { id: true },
        take: lote,
      });
      if (filas.length === 0) return 0;
      const { count } = await db.revelacionContacto.updateMany({
        where: { id: { in: filas.map((f) => f.id) } },
        data: { ip: null },
      });
      return count;
    },
    pendientes: (db, ahora) =>
      db.revelacionContacto.count({ where: { ip: { not: null }, reveladoEn: { lt: hace(ahora, DIAS_RETENCION_IP_REVELACION * MS_DIA) } } }),
  },
];

export interface OpcionesMantenimiento {
  ahora?: Date;
  presupuestoMs?: number;
  tamanoLote?: number;
  /** Reloj monotónico en ms; inyectable para probar el presupuesto sin esperar. */
  reloj?: () => number;
}

export interface FalloTarea {
  tarea: NombreTarea;
  /** Solo tipo y código del error (nunca el mensaje: los errores de BD traen valores). */
  error: { name: string; code?: string };
}

export interface ResultadoMantenimiento {
  /** Filas procesadas en total en esta corrida. */
  purgados: number;
  /** Filas que siguen pendientes (la siguiente corrida las recoge). */
  restantes: number;
  porTarea: Record<NombreTarea, { procesados: number; restantes: number }>;
  presupuestoAgotado: boolean;
  fallos: FalloTarea[];
}

function describirFallo(err: unknown): FalloTarea["error"] {
  if (err instanceof Error) {
    const code = (err as { code?: unknown }).code;
    return typeof code === "string" ? { name: err.name, code } : { name: err.name };
  }
  return { name: "NoError" };
}

/**
 * Ejecuta una corrida de mantenimiento. Un fallo en una tarea no detiene a las demás: se registra
 * en `fallos` y esa tarea se salta el resto de la corrida (reintentarla en caliente solo
 * repetiría el mismo error).
 */
export async function ejecutarMantenimiento(
  db: PrismaClient,
  opciones: OpcionesMantenimiento = {},
): Promise<ResultadoMantenimiento> {
  const ahora = opciones.ahora ?? new Date();
  const presupuestoMs = opciones.presupuestoMs ?? PRESUPUESTO_MS;
  const reloj = opciones.reloj ?? Date.now;
  const inicio = reloj();
  const enPresupuesto = () => reloj() - inicio < presupuestoMs;

  const procesados = new Map<NombreTarea, number>(TAREAS.map((t) => [t.nombre, 0]));
  const fallos: FalloTarea[] = [];
  let activas = [...TAREAS];
  let presupuestoAgotado = false;

  while (activas.length > 0) {
    const siguientes: Tarea[] = [];
    for (const tarea of activas) {
      if (!enPresupuesto()) {
        presupuestoAgotado = true;
        break;
      }
      try {
        const lote = opciones.tamanoLote ?? tarea.lote;
        const n = await tarea.procesarLote(db, ahora, lote);
        procesados.set(tarea.nombre, (procesados.get(tarea.nombre) ?? 0) + n);
        if (n >= lote) siguientes.push(tarea); // lote lleno ⇒ probablemente queda más
      } catch (err) {
        fallos.push({ tarea: tarea.nombre, error: describirFallo(err) });
      }
    }
    if (presupuestoAgotado) break;
    activas = siguientes;
  }

  const porTarea = {} as ResultadoMantenimiento["porTarea"];
  let restantes = 0;
  let purgados = 0;
  for (const tarea of TAREAS) {
    let pendiente = 0;
    try {
      pendiente = await tarea.pendientes(db, ahora);
    } catch (err) {
      // Sin conteo no hay cifra honesta: se reporta el fallo y 0 para esa tarea.
      if (!fallos.some((f) => f.tarea === tarea.nombre)) fallos.push({ tarea: tarea.nombre, error: describirFallo(err) });
    }
    const hechos = procesados.get(tarea.nombre) ?? 0;
    porTarea[tarea.nombre] = { procesados: hechos, restantes: pendiente };
    restantes += pendiente;
    purgados += hechos;
  }

  return { purgados, restantes, porTarea, presupuestoAgotado, fallos };
}
