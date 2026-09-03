import Link from "next/link";
import { computarIndicesZona, zonasRankeadas } from "@/core/zones/computo";
import { PESOS_POR_FASE } from "@/core/zones/contract";
import { prisma } from "@/lib/db";

/**
 * Panel de análisis de zonas vulnerables (fase-consciente). Recalcula el índice del incidente
 * activo y lo rankea. Muestra los PESOS usados (auditable, no caja negra).
 */
export const dynamic = "force-dynamic";

export default async function ZonasPage() {
  await computarIndicesZona();
  const zonas = await zonasRankeadas();
  const incidente = await prisma.incidente.findFirst({
    where: { fase: { not: "CERRADO" } },
    orderBy: { iniciadoEn: "desc" },
    select: { nombre: true, fase: true },
  });

  const pesos = incidente && incidente.fase !== "CERRADO" ? PESOS_POR_FASE[incidente.fase] : null;

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-xl font-bold">Zonas vulnerables · Puente</h1>
          <p className="text-sm text-gray-500">
            {incidente?.nombre} · fase {incidente?.fase.toLowerCase()}
          </p>
        </div>
        <Link href="/panel" className="rounded border px-3 py-1.5 text-sm font-medium">
          ← Lista
        </Link>
      </header>

      {pesos && (
        <p className="mt-3 text-xs text-gray-500">
          Pesos ({incidente!.fase.toLowerCase()}): impacto {pesos.impactoEvento} · amenaza {pesos.amenaza} ·
          exposición {pesos.exposicion} · IPM {pesos.ipm}. Capas estructurales aún sin datos (ver DEUDA).
        </p>
      )}

      <ol className="mt-4 space-y-2">
        {zonas.map((z, i) => (
          <li key={z.codMpio} className="rounded-lg border p-3">
            <div className="flex items-center gap-3">
              <span className="w-6 text-right text-sm font-bold text-gray-400">{i + 1}</span>
              <span className="flex-1 text-sm font-medium">{z.nombre}</span>
              <span className="text-sm font-mono">{(z.indice * 100).toFixed(0)}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded bg-gray-100">
              <div className="h-full bg-red-500" style={{ width: `${Math.round(z.indice * 100)}%` }} />
            </div>
            <p className="mt-1 text-[11px] text-gray-500">
              {z.soporte} solicitud(es) · impacto del evento {(z.capas.impactoEvento * 100).toFixed(0)}%
            </p>
          </li>
        ))}
        {zonas.length === 0 && <li className="text-sm text-gray-500">Sin datos de zona todavía.</li>}
      </ol>
    </main>
  );
}
