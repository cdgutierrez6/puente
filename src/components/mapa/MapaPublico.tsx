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
      <div>
        {tilesFallaron && <AvisoTilesFallidos />}
        <section
          aria-label="Mapa de zonas. La tabla que sigue contiene la misma información."
          className={`${ALTO_LIENZO} overflow-hidden rounded-tarjeta border border-gray-200`}
        >
          <MapaZonas zonas={estado.zonas} tiles={tiles} onFalloTiles={() => setTilesFallaron(true)} />
        </section>
      </div>
      <LeyendaMapa />
      <ListaZonas zonas={estado.zonas} />
    </div>
  );
}
