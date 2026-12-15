import { EstadoCargando, Skeleton } from "@/components/Skeleton";

/** Esqueleto del mapa: reserva el alto del lienzo para que no salte el layout (CLS). */
export default function CargandoMapa() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-6xl px-4 py-6">
      <EstadoCargando etiqueta="Cargando el mapa">
        <Skeleton className="h-8 w-2/3 max-w-sm" />
        <Skeleton className="mt-3 h-4 w-full max-w-lg" />
        <Skeleton className="mt-6 h-[60vh] min-h-72 w-full rounded-tarjeta" />
      </EstadoCargando>
    </main>
  );
}
