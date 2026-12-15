import { EstadoCargando, Skeleton } from "@/components/Skeleton";

/** Esqueleto del seguimiento: la víctima ve que su caso se está cargando, no una pantalla en blanco. */
export default function CargandoSeguimiento() {
  return (
    <main id="contenido" className="mx-auto max-w-md px-5 py-12">
      <EstadoCargando etiqueta="Cargando el estado de tu caso">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="mt-4 h-24 w-full rounded-tarjeta" />
        <Skeleton className="mt-4 h-40 w-full rounded-tarjeta" />
      </EstadoCargando>
    </main>
  );
}
