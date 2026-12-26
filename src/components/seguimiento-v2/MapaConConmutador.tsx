"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { ALTO_LIENZO, AvisoTilesFallidos, CargandoZonas, ErrorZonas, SinZonas } from "@/components/mapa/EstadosMapa";
import { FiltrosZonas } from "@/components/mapa/FiltrosZonas";
import { LeyendaMapa } from "@/components/mapa/LeyendaMapa";
import { ListaZonas } from "@/components/mapa/ListaZonas";
import type { ConfigTiles } from "@/components/mapa/tiles";
import { useZonasMapa } from "@/components/mapa/useZonasMapa";
import { SIN_FILTRO, filtrarZonas, type FiltroZonas } from "@/components/mapa/zonas";
import { ConmutadorVista } from "./ConmutadorVista";
import { leerConexion, vistaInicial, type VistaMapa } from "./conexion";

/** MapLibre se reconstruye al cambiar las zonas: se espera a que la persona deje de escribir. */
const ESPERA_AL_ESCRIBIR_MS = 350;

// El mapa se importa SOLO si se muestra: en la vista Lista no se descarga MapLibre ni un tile.
const MapaZonas = dynamic(() => import("@/components/mapa/MapaZonas"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

/**
 * Mapa público v2: mismos datos y mismo piso de privacidad que v1 (las zonas ya vienen filtradas
 * por k=5 desde la API; aquí no se toca ese umbral), con un conmutador Mapa | Lista.
 *
 * La vista por defecto la decide la conexión; la persona puede cambiarla y su elección manda.
 * `leerConexion()` se llama al renderizar, pero este bloque solo se pinta cuando las zonas ya
 * llegaron (después de hidratar), así que no puede desajustar el HTML del servidor.
 */
export function MapaConConmutador({ tiles }: { tiles: Pick<ConfigTiles, "plantilla" | "atribucion"> }) {
  const { estado, reintentar } = useZonasMapa();
  const [tilesFallaron, setTilesFallaron] = useState(false);
  const [elegida, setElegida] = useState<VistaMapa | null>(null);

  const [filtro, setFiltro] = useState<FiltroZonas>(SIN_FILTRO);
  const [textoAplicado, setTextoAplicado] = useState(SIN_FILTRO.texto);
  useEffect(() => {
    const espera = setTimeout(() => setTextoAplicado(filtro.texto), ESPERA_AL_ESCRIBIR_MS);
    return () => clearTimeout(espera);
  }, [filtro.texto]);
  // Memorizado: un arreglo nuevo en cada render reconstruiría el mapa.
  const visibles = useMemo(
    () => (estado.tipo === "listo" ? filtrarZonas(estado.zonas, { nivel: filtro.nivel, texto: textoAplicado }) : []),
    [estado, filtro.nivel, textoAplicado],
  );

  if (estado.tipo === "cargando") return <CargandoZonas />;
  if (estado.tipo === "error") return <ErrorZonas onReintentar={reintentar} />;
  if (estado.zonas.length === 0) return <SinZonas />;

  const vista = elegida ?? vistaInicial(leerConexion());

  return (
    <div className="space-y-6">
      {/* Una sola fila para controles: cada línea de más empuja el mapa fuera de la primera pantalla. */}
      <div className="flex flex-wrap items-start gap-3">
        <ConmutadorVista vista={vista} onCambiar={setElegida} />
        <FiltrosZonas filtro={filtro} onCambiar={setFiltro} visibles={visibles.length} total={estado.zonas.length} />
        {vista === "lista" && (
          <p className="w-full text-sm text-gray-700">La lista tiene las mismas zonas que el mapa y carga más rápido.</p>
        )}
      </div>

      {/* Sin coincidencias no se pinta ni mapa ni tabla vacíos: el aviso está en los filtros. */}
      {vista === "mapa" && visibles.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
          <div className="min-w-0">
            {tilesFallaron && <AvisoTilesFallidos />}
            <section
              aria-label="Mapa de zonas. La tabla que sigue contiene la misma información."
              className={`${ALTO_LIENZO} overflow-hidden rounded-tarjeta border border-gray-300 shadow-sm`}
            >
              <MapaZonas zonas={visibles} tiles={tiles} onFalloTiles={() => setTilesFallaron(true)} />
            </section>
          </div>
          <LeyendaMapa zonas={estado.zonas} />
        </div>
      )}
      {visibles.length > 0 && <ListaZonas zonas={visibles} />}
      {/* En «Lista» la tabla va primero: la leyenda explica, no debe tapar los datos. */}
      {vista === "lista" && <LeyendaMapa zonas={estado.zonas} />}
    </div>
  );
}
