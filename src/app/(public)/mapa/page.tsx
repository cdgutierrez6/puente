import type { Metadata } from "next";
import { NotaZonasDeColombia } from "@/components/AvisoLineasDeColombia";
import { MapaPublico } from "@/components/mapa/MapaPublico";
import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { NotaNumeroDeColombia } from "@/components/NotaNumeroDeColombia";
import { MapaConConmutador } from "@/components/seguimiento-v2";
import { esUiV2 } from "@/lib/ui-version";
import { ATRIBUCION_OSM, resolverTiles } from "@/components/mapa/tiles";

export const metadata: Metadata = {
  title: "Mapa de estado · Puente",
  description: "Necesidades agregadas por municipio durante una emergencia. Sin datos personales.",
};

/**
 * Proveedor de tiles por DEFECTO (OpenStreetMap comunitario, solo apto para volumen bajo).
 * Se sobrescribe con NEXT_PUBLIC_TILES_URL (plantilla https con {z}/{x}/{y}) y, si el proveedor
 * lo exige, NEXT_PUBLIC_TILES_ATTRIBUTION. El origen debe coincidir con ORIGEN_TILES de
 * src/lib/csp.ts; src/__tests__/headers.test.ts lee este archivo para verificarlo, por eso la
 * constante vive aquí y no en un módulo aparte.
 */
const TILES_POR_DEFECTO = {
  plantilla: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  atribucion: ATRIBUCION_OSM,
};

export default function MapaPage() {
  const tiles = resolverTiles({
    url: process.env.NEXT_PUBLIC_TILES_URL,
    atribucion: process.env.NEXT_PUBLIC_TILES_ATTRIBUTION,
    porDefecto: TILES_POR_DEFECTO,
  });
  if (tiles.advertencia) console.warn(`[mapa] ${tiles.advertencia}; se usa el proveedor por defecto.`);

  return (
    <main id="contenido" className="mx-auto w-full max-w-6xl px-4 py-6">
      <header className="mb-4">
        <h1 className="text-2xl font-bold">Mapa de estado</h1>
        <p className="mt-1 text-sm text-gray-600">
          Necesidades agregadas por municipio. Sin datos personales. Si es una emergencia, llama al{" "}
          <EnlaceEmergenciaDelLugar sinLugar className="font-semibold underline underline-offset-2" />{" "}
          <NotaNumeroDeColombia />
        </p>
        <NotaZonasDeColombia />
      </header>
      {/* v2: conmutador Mapa | Lista (lista por defecto con conexión lenta). v1 no cambia. */}
      {esUiV2() ? <MapaConConmutador tiles={tiles} /> : <MapaPublico tiles={tiles} />}
    </main>
  );
}
