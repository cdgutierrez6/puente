import Link from "next/link";
import { listarOrganizaciones } from "@/core/organizaciones/aprobacion";
import { aprobarOrgAccion, revocarOrgAccion } from "../acciones";
import { requerirCoordinacion } from "../guards";

export const dynamic = "force-dynamic";

const COLOR_NIVEL: Record<string, string> = {
  NO_VERIFICADA: "bg-amber-100 text-amber-800",
  BASICA: "bg-blue-100 text-blue-800",
  VERIFICADA_ALTA: "bg-emerald-100 text-emerald-800",
};

export default async function OrganizacionesPage() {
  // Sólo coordinación/admin gestiona el vetting de organizaciones (fuente única del guard).
  await requerirCoordinacion();

  const orgs = await listarOrganizaciones();

  return (
    <main id="contenido" className="mx-auto max-w-3xl px-4 py-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-xl font-bold">Organizaciones · Puente</h1>
          <p className="text-sm text-gray-500">{orgs.length} registradas · aprueba antes de que operen.</p>
        </div>
        <Link href="/panel" className="rounded border px-3 py-1.5 text-sm font-medium">
          ← Lista
        </Link>
      </header>

      <ul className="mt-4 space-y-3">
        {orgs.map((o) => (
          <li key={o.id} className="rounded-xl border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{o.nombre}</span>
              <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${COLOR_NIVEL[o.nivel]}`}>
                {o.nivel === "NO_VERIFICADA" ? "pendiente" : o.nivel === "BASICA" ? "básica" : "verificada alta"}
              </span>
              <span className="text-xs text-gray-400">{o.miembros} miembro(s)</span>
            </div>
            {o.contactoEmail && <p className="mt-1 text-xs text-gray-500">{o.contactoEmail}</p>}
            {o.descripcion && <p className="mt-2 text-sm text-gray-700">{o.descripcion}</p>}
            <p className="mt-1 text-xs text-gray-500">
              Ayuda: {o.categorias.map((c) => c.toLowerCase().replace(/_/g, " ")).join(", ") || "—"}
              {o.zonaCobertura.length > 0 ? ` · ${o.zonaCobertura.length} municipio(s)` : " · cobertura amplia"}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <form action={aprobarOrgAccion}>
                <input type="hidden" name="orgId" value={o.id} />
                <input type="hidden" name="nivel" value="BASICA" />
                <button className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white">
                  Aprobar (básica · contacto mediado)
                </button>
              </form>
              <form action={aprobarOrgAccion}>
                <input type="hidden" name="orgId" value={o.id} />
                <input type="hidden" name="nivel" value="VERIFICADA_ALTA" />
                <button className="rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white">
                  Verificar alta (contacto directo)
                </button>
              </form>
              {o.nivel !== "NO_VERIFICADA" && (
                <form action={revocarOrgAccion}>
                  <input type="hidden" name="orgId" value={o.id} />
                  <button className="rounded border px-2 py-1 text-xs font-medium">Revocar</button>
                </form>
              )}
            </div>
          </li>
        ))}
        {orgs.length === 0 && <li className="text-sm text-gray-500">Aún no hay organizaciones registradas.</li>}
      </ul>
    </main>
  );
}
