import Link from "next/link";
import { prisma } from "@/lib/db";
import type { EstadoItem } from "@prisma/client";

/** Columnas del tablero de coordinación (estados operativos principales). */
const COLUMNAS: { estado: EstadoItem; titulo: string }[] = [
  { estado: "NUEVO", titulo: "Entrada" },
  { estado: "ASIGNADO", titulo: "Asignado" },
  { estado: "EN_PROGRESO", titulo: "En progreso" },
  { estado: "RESUELTO", titulo: "Hecho" },
];

const COLOR_PRIORIDAD: Record<string, string> = {
  CRITICO: "border-l-red-600",
  ALTO: "border-l-orange-500",
  MEDIO: "border-l-yellow-400",
  INFORMATIVO: "border-l-gray-300",
};

export default async function TableroPage() {
  const items = await prisma.itemDeAyuda.findMany({
    where: {
      estado: { in: COLUMNAS.map((c) => c.estado) },
      caso: { incidente: { fase: { not: "CERRADO" } } },
    },
    include: { caso: { include: { municipio: { select: { nombre: true } } } } },
    orderBy: { caso: { prioridad: "desc" } },
    take: 400,
  });

  const porColumna = (estado: EstadoItem) => items.filter((i) => i.estado === estado);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <header className="flex items-center justify-between border-b pb-4">
        <h1 className="text-xl font-bold">Tablero · Puente</h1>
        <Link href="/panel" className="rounded border px-3 py-1.5 text-sm font-medium">
          ← Lista
        </Link>
      </header>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {COLUMNAS.map((col) => {
          const cards = porColumna(col.estado);
          return (
            <section key={col.estado} className="rounded-xl bg-gray-100 p-3">
              <h2 className="mb-2 text-sm font-semibold">
                {col.titulo} <span className="text-gray-400">({cards.length})</span>
              </h2>
              <ul className="space-y-2">
                {cards.map((item) => (
                  <li
                    key={item.id}
                    className={`rounded-lg border-l-4 bg-white p-2 shadow-sm ${COLOR_PRIORIDAD[item.caso.prioridadNivel]}`}
                  >
                    <p className="text-xs font-medium">
                      {item.categoria.toLowerCase().replace(/_/g, " ")}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {item.caso.municipio.nombre} · {item.caso.prioridadNivel.toLowerCase()}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
