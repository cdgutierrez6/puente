import Link from "next/link";
import { sugerenciasDePanel } from "@/core/matching/sugerencias";
import { requerirCoordinacion } from "../guards";

export const dynamic = "force-dynamic";

export default async function SugerenciasPage() {
  // El tablero de sugerencias es una herramienta de coordinación → sólo COORDINADOR/ADMIN.
  await requerirCoordinacion();
  const sugerencias = await sugerenciasDePanel();

  return (
    <main id="contenido" className="mx-auto max-w-3xl px-4 py-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-xl font-bold">Sugerencias de match · Puente</h1>
          <p className="text-sm text-gray-500">
            Qué organización aprobada podría atender cada necesidad. La asignación la decide una persona.
          </p>
        </div>
        <Link href="/panel" className="rounded border px-3 py-1.5 text-sm font-medium">
          ← Lista
        </Link>
      </header>

      <ul className="mt-4 space-y-3">
        {sugerencias.map((s) => (
          <li key={s.itemId} className="rounded-xl border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{s.categoria.toLowerCase().replace(/_/g, " ")}</span>
              <span className="text-xs text-gray-500">{s.municipio}</span>
              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                {s.prioridadNivel.toLowerCase()}
              </span>
            </div>
            <ul className="mt-2 space-y-1">
              {s.candidatos.map((c, i) => (
                <li key={i} className="flex items-center justify-between rounded-lg bg-gray-50 p-2 text-sm">
                  <span className="font-medium">{c.organizacion}</span>
                  <span className="text-xs text-gray-500">{c.razones.join(" · ")}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
        {sugerencias.length === 0 && (
          <li className="rounded-lg border border-dashed p-4 text-sm text-gray-500">
            Sin sugerencias todavía. Se generan cuando hay necesidades abiertas y organizaciones
            aprobadas con oferta que las cubra.
          </li>
        )}
      </ul>
    </main>
  );
}
