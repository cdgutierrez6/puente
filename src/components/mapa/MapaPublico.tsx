"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { ALTO_LIENZO, AvisoTilesFallidos, CargandoZonas, ErrorZonas, SinZonas } from "./EstadosMapa";
import { LeyendaMapa } from "./LeyendaMapa";
import { ListaZonas } from "./ListaZonas";
import type { ConfigTiles } from "./tiles";
import { useZonasMapa } from "./useZonasMapa";

// ssr:false exige un Client Component (por eso este archivo lo es).
const MapaZonas = dynamic(() => import("./MapaZonas"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

/** Orquesta los estados del mapa público: cargando · error · vacío · listo (mapa + lista). */
export function MapaPublico({ tiles }: { tiles: Pick<ConfigTiles, "plantilla" | "atribucion"> }) {
  const { estado, reintentar } = useZonasMapa();
  const [tilesFallaron, setTilesFallaron] = useState(false);

  if (estado.tipo === "cargando") return <CargandoZonas />;
  if (estado.tipo === "error") return <ErrorZonas onReintentar={reintentar} />;
  if (estado.zonas.length === 0) return <SinZonas />;

  return (
    <div className="space-y-6">
      {/* En escritorio el mapa manda (columna ancha) y la leyenda queda a su lado, a la vista. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div className="min-w-0">
          {tilesFallaron && <AvisoTilesFallidos />}
          <section
            aria-label="Mapa de zonas. La tabla que sigue contiene la misma información."
            className={`${ALTO_LIENZO} overflow-hidden rounded-tarjeta border border-gray-300 shadow-sm`}
          >
            <MapaZonas zonas={estado.zonas} tiles={tiles} onFalloTiles={() => setTilesFallaron(true)} />
          </section>
        </div>
        <LeyendaMapa zonas={estado.zonas} />
      </div>
      <ListaZonas zonas={estado.zonas} />
    </div>
  );
}
