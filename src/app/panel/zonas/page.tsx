import Link from "next/link";
import { zonasRankeadas } from "@/core/zones/computo";
import { PESOS_POR_FASE } from "@/core/zones/contract";
import { prisma } from "@/lib/db";
import { BOTON } from "@/components/panel/estilos";
import { FormularioAccion } from "@/components/panel/FormularioAccion";
import { RegionAnuncios } from "@/components/panel/RegionAnuncios";
import { computarZonasConResultado } from "../acciones";

/**
 * Panel de análisis de zonas (fase-consciente). SOLO LEE lo ya computado; el recálculo es una
 * Server Action explícita (nunca en el render → sin escrituras por prefetch). Coordinador-only
 * (layout /panel + proxy). Muestra los pesos efectivos usados (auditable).
 */
export const dynamic = "force-dynamic";

export default async function ZonasPage() {
  const incidente = await prisma.incidente.findFirst({
    where: { fase: { not: "CERRADO" } },
    orderBy: { iniciadoEn: "desc" },
    select: { id: true, nombre: true, fase: true },
  });
  const zonas = incidente ? await zonasRankeadas(prisma, incidente.id) : [];
  const pesos = incidente && incidente.fase !== "CERRADO" ? PESOS_POR_FASE[incidente.fase] : null;

  return (
    <main id="contenido" className="mx-auto max-w-3xl px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-300 pb-4">
        <div>
          <h1 className="text-xl font-bold">Zonas vulnerables · Puente</h1>
          <p className="text-sm text-gray-500">
            {incidente ? `${incidente.nombre} · fase ${incidente.fase.toLowerCase()}` : "Sin incidente activo"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FormularioAccion
            accion={computarZonasConResultado}
            etiqueta="Recalcular"
            mensajeExito="Zonas recalculadas."
            variante="primario"
          />
          <Link href="/panel" className={BOTON.secundario}>
            ← Lista de casos
          </Link>
        </div>
      </header>

      {pesos && (
        <p className="mt-3 text-sm text-gray-700">
          Fase {incidente!.fase.toLowerCase()}. Hoy el ranking usa solo el <strong>impacto del evento</strong>
          {" "}(nuestras solicitudes agregadas); las capas estructurales (IPM/amenaza/exposición) aún sin
          datos (ver DEUDA). El índice se renormaliza sobre las capas con dato.
        </p>
      )}

      <ol className="mt-4 space-y-2">
        {zonas.map((z, i) => (
          <li key={z.codMpio} className="rounded-xl border border-gray-300 p-3">
            <div className="flex items-center gap-3">
              <span className="w-8 text-right text-sm font-bold text-gray-600">{i + 1}º</span>
              <span className="flex-1 text-sm font-medium">{z.nombre}</span>
              <span className="font-mono text-sm" title="índice de impacto 0–100">
                {(z.indice * 100).toFixed(0)}
              </span>
            </div>
            <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded bg-gray-100">
              <div className="h-full bg-red-500" style={{ width: `${Math.round(z.indice * 100)}%` }} />
            </div>
            <p className="mt-1 text-xs text-gray-600">{z.soporte} solicitud(es) en la zona</p>
          </li>
        ))}
        {zonas.length === 0 && (
          <li className="rounded-xl border-2 border-dashed border-gray-300 p-4 text-sm text-gray-700">
            Sin datos de zona. Pulsa <strong>Recalcular</strong> para computar el índice del incidente activo.
          </li>
        )}
      </ol>

      <RegionAnuncios />
    </main>
  );
}
