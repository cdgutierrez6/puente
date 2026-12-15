import Link from "next/link";
import { prisma } from "@/lib/db";
import { log } from "@/lib/log";
import type { EstadoItem } from "@prisma/client";
import { EstadoVacio } from "@/components/panel/EstadoVacio";
import { BOTON } from "@/components/panel/estilos";
import { etiquetaCategoria } from "@/components/panel/etiquetas";
import { InsigniaPrioridad } from "@/components/panel/InsigniaPrioridad";

/** Lee BD en cada visita: nunca debe ejecutarse durante `next build`. */
export const dynamic = "force-dynamic";

/** Columnas del tablero de coordinación (estados operativos principales). */
const COLUMNAS: { estado: EstadoItem; titulo: string }[] = [
  { estado: "NUEVO", titulo: "Entrada" },
  { estado: "ASIGNADO", titulo: "Asignado" },
  { estado: "EN_PROGRESO", titulo: "En progreso" },
  { estado: "RESUELTO", titulo: "Hecho" },
];

/** Tope de ítems del tablero (el que ya tenía). */
const MAX_ITEMS = 400;

async function cargarItems() {
  return prisma.itemDeAyuda.findMany({
    where: {
      estado: { in: COLUMNAS.map((c) => c.estado) },
      caso: { incidente: { fase: { not: "CERRADO" } } },
    },
    include: { caso: { include: { municipio: { select: { nombre: true } } } } },
    orderBy: [{ caso: { prioridad: "desc" } }, { id: "asc" }],
    take: MAX_ITEMS,
  });
}

export default async function TableroPage() {
  let items: Awaited<ReturnType<typeof cargarItems>> | null;
  try {
    items = await cargarItems();
  } catch (err) {
    log.error("panel.tablero_fallo", { err });
    items = null;
  }

  return (
    <main id="contenido" className="mx-auto max-w-6xl px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-300 pb-4">
        <h1 className="text-xl font-bold">Tablero · Puente</h1>
        <Link href="/panel" className={BOTON.secundario}>
          ← Lista de casos
        </Link>
      </header>

      {items === null ? (
        <EstadoVacio titulo="No se pudo cargar el tablero" alerta>
          Hubo un problema al leer la información.{" "}
          <Link href="/panel/tablero" className="font-semibold underline">
            Reintentar
          </Link>
        </EstadoVacio>
      ) : items.length === 0 ? (
        <EstadoVacio titulo="No hay necesidades abiertas">Cuando lleguen solicitudes aparecerán en la columna Entrada.</EstadoVacio>
      ) : (
        <>
          {items.length === MAX_ITEMS && (
            <p className="mt-3 text-sm text-amber-950">Se muestran las {MAX_ITEMS} necesidades de mayor prioridad.</p>
          )}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COLUMNAS.map((col) => {
              const cards = items.filter((i) => i.estado === col.estado);
              return (
                <section key={col.estado} aria-labelledby={`col-${col.estado}`} className="rounded-2xl bg-gray-100 p-3">
                  <h2 id={`col-${col.estado}`} className="mb-2 text-sm font-semibold">
                    {col.titulo} <span className="font-normal text-gray-600">({cards.length})</span>
                  </h2>
                  {cards.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-gray-400 p-3 text-center text-xs text-gray-600">Sin necesidades</p>
                  ) : (
                    <ul className="space-y-2">
                      {cards.map((item) => (
                        <li key={item.id} className="rounded-xl bg-white p-3 shadow-elev-1">
                          <p className="text-sm font-medium capitalize">{etiquetaCategoria(item.categoria)}</p>
                          <p className="mt-1 text-xs text-gray-700">{item.caso.municipio.nombre}</p>
                          <div className="mt-2">
                            {/* Texto + forma + color: antes solo un borde de color indicaba la prioridad. */}
                            <InsigniaPrioridad nivel={item.caso.prioridadNivel} />
                                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
