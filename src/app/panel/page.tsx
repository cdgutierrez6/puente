import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  verificarCasoAccion,
  reclamarAccion,
  liberarAccion,
  completarAccion,
  descartarAccion,
  enProgresoAccion,
  salirAccion,
} from "./acciones";
import { RevelarContacto } from "./RevelarContacto";
import { puedeOperar, esPrivilegiado } from "@/core/organizaciones/permisos";
import { estaDesactualizado } from "@/core/coordinacion/frescura";

/** Color del badge por nivel de prioridad. */
const COLOR_PRIORIDAD: Record<string, string> = {
  CRITICO: "bg-red-600 text-white",
  ALTO: "bg-orange-500 text-white",
  MEDIO: "bg-yellow-400 text-black",
  INFORMATIVO: "bg-gray-300 text-black",
};

export default async function PanelPage() {
  const session = await auth();
  const puedeVerificar = session?.user ? esPrivilegiado(session.user.rol) : false;

  // "Puede operar" (reclamar/descartar) vive en una sola fuente (core/organizaciones/permisos),
  // la misma que usan las server actions: la UI y el servidor nunca derivan.
  const puedeReclamar = session?.user
    ? await puedeOperar({ rol: session.user.rol, organizacionId: session.user.organizacionId })
    : false;
  const orgPendiente = session?.user.rol === "VOLUNTARIO" && !puedeReclamar;

  const casos = await prisma.caso.findMany({
    where: { incidente: { fase: { not: "CERRADO" } } },
    orderBy: [{ prioridad: "desc" }, { creadoEn: "desc" }],
    take: 100,
    include: {
      municipio: { select: { nombre: true } },
      items: {
        orderBy: { creadoEn: "asc" },
        include: { reclamos: { where: { estado: "ACTIVO" }, take: 1 } },
      },
    },
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-xl font-bold">Coordinación · Puente</h1>
          <p className="text-sm text-gray-500">{session?.user.email}</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/mapa" className="rounded border px-3 py-1.5 font-medium">
            Mapa
          </Link>
          <Link href="/panel/zonas" className="rounded border px-3 py-1.5 font-medium">
            Zonas
          </Link>
          <Link href="/panel/tablero" className="rounded border px-3 py-1.5 font-medium">
            Tablero
          </Link>
          {puedeVerificar && (
            <>
              <Link href="/panel/sugerencias" className="rounded border px-3 py-1.5 font-medium">
                Sugerencias
              </Link>
              <Link href="/panel/organizaciones" className="rounded border px-3 py-1.5 font-medium">
                Organizaciones
              </Link>
            </>
          )}
          <form action={salirAccion}>
            <button className="rounded border px-3 py-1.5 font-medium">Salir</button>
          </form>
        </div>
      </header>

      {orgPendiente && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          ⏳ Tu organización está <strong>pendiente de aprobación</strong>. Podrás reclamar casos y ver
          contactos cuando un coordinador la apruebe.
        </p>
      )}

      <p className="mt-4 text-sm text-gray-600">{casos.length} casos · ordenados por prioridad.</p>

      <ul className="mt-4 space-y-3">
        {casos.map((caso) => (
          <li key={caso.id} className="rounded-xl border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded px-2 py-0.5 text-xs font-bold ${COLOR_PRIORIDAD[caso.prioridadNivel]}`}>
                {caso.prioridadNivel}
              </span>
              <span className="text-sm font-medium">{caso.municipio.nombre}</span>
              <span className="text-xs text-gray-400">
                {caso.viaIntake === "TERCERO" ? "reporte de tercero" : "auto-reporte"}
              </span>
              {estaDesactualizado(caso.caducaEn) && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                  ⏳ desactualizado
                </span>
              )}
              {caso.estadoVerificacion === "NO_VERIFICADO" ? (
                puedeVerificar && (
                  <form action={verificarCasoAccion} className="ml-auto">
                    <input type="hidden" name="casoId" value={caso.id} />
                    <button className="rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white">
                      Verificar
                    </button>
                  </form>
                )
              ) : (
                <span className="ml-auto text-xs font-medium text-emerald-700">✓ verificado</span>
              )}
            </div>

            <p className="mt-2 text-sm text-gray-700">{caso.resumenPublico}</p>

            <ul className="mt-3 space-y-2">
              {caso.items.map((item) => {
                const reclamo = item.reclamos[0];
                return (
                  <li key={item.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-gray-50 p-2">
                    <span className="text-xs font-medium">
                      {item.categoria.toLowerCase().replace(/_/g, " ")}
                    </span>
                    <span className="rounded bg-gray-200 px-1.5 py-0.5 text-[10px] uppercase">
                      {item.estado.toLowerCase().replace(/_/g, " ")}
                    </span>

                    {!reclamo && item.estado === "NUEVO" && puedeReclamar && (
                      <div className="ml-auto flex items-center gap-2">
                        <form action={reclamarAccion}>
                          <input type="hidden" name="itemId" value={item.id} />
                          <button className="rounded bg-gray-900 px-2 py-1 text-xs font-medium text-white">
                            Reclamar
                          </button>
                        </form>
                        <form action={descartarAccion}>
                          <input type="hidden" name="itemId" value={item.id} />
                          <input type="hidden" name="estado" value="YA_NO_NECESARIO" />
                          <button className="rounded border px-2 py-1 text-xs font-medium text-gray-500">
                            Ya no necesario
                          </button>
                        </form>
                      </div>
                    )}

                    {reclamo && (
                      <div className="ml-auto flex flex-wrap items-center gap-2">
                        <RevelarContacto casoId={caso.id} reclamoId={reclamo.id} />
                        {item.estado === "ASIGNADO" && (
                          <form action={enProgresoAccion}>
                            <input type="hidden" name="reclamoId" value={reclamo.id} />
                            <button className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white">
                              En progreso
                            </button>
                          </form>
                        )}
                        <form action={completarAccion}>
                          <input type="hidden" name="reclamoId" value={reclamo.id} />
                          <button className="rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white">
                            Completar
                          </button>
                        </form>
                        <form action={liberarAccion}>
                          <input type="hidden" name="reclamoId" value={reclamo.id} />
                          <button className="rounded border px-2 py-1 text-xs font-medium">Liberar</button>
                        </form>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </main>
  );
}
