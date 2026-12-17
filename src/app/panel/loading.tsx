import { EstadoCargando, Skeleton } from "@/components/Skeleton";

/** Esqueleto del panel: encabezado + lista de tarjetas de casos. */
export default function CargandoPanel() {
  return (
    <main id="contenido" className="mx-auto max-w-5xl px-4 py-6">
      <EstadoCargando etiqueta="Cargando el panel">
        <Skeleton className="h-8 w-1/2 max-w-xs" />
        <Skeleton className="mt-2 h-4 w-1/3 max-w-[12rem]" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-tarjeta" />
          ))}
        </div>
      </EstadoCargando>
    </main>
  );
}
