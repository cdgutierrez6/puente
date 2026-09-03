"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

/**
 * Mapa público de estado por zona. Muestra SOLO agregados por municipio (conteos), nunca casos
 * individuales ni PII. Círculos coloreados por criticidad y dimensionados por volumen.
 */

const ESTILO_OSM: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

interface ZonaMapa {
  codMpio: string;
  nombre: string;
  lat: number;
  lng: number;
  total: number;
  criticos: number;
  desactualizados: number;
}

/** Escapa HTML para inyectar texto de datos en el popup sin riesgo de XSS. */
function esc(s: unknown): string {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string,
  );
}

export default function MapaPage() {
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contenedor.current) return;
    const map = new maplibregl.Map({
      container: contenedor.current,
      style: ESTILO_OSM,
      center: [-73.5, 4.6],
      zoom: 4.5,
    });

    map.on("load", async () => {
      map.addSource("zonas", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "zonas-circulos",
        type: "circle",
        source: "zonas",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["get", "total"], 1, 6, 25, 22, 100, 40],
          "circle-color": [
            "case",
            [">", ["get", "criticos"], 0], "#dc2626",
            [">", ["get", "total"], 5], "#f97316",
            "#eab308",
          ],
          "circle-opacity": 0.65,
          "circle-stroke-width": 1,
          "circle-stroke-color": "#fff",
        },
      });

      try {
        const zonas: ZonaMapa[] = (await (await fetch("/api/mapa")).json()).data ?? [];
        const fc: GeoJSON.FeatureCollection = {
          type: "FeatureCollection",
          features: zonas.map((z) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [z.lng, z.lat] },
            properties: { nombre: z.nombre, total: z.total, criticos: z.criticos, desactualizados: z.desactualizados },
          })),
        };
        (map.getSource("zonas") as maplibregl.GeoJSONSource).setData(fc);
      } catch {
        /* sin datos: el mapa queda vacío */
      }

      map.on("click", "zonas-circulos", (e: maplibregl.MapLayerMouseEvent) => {
        const p = e.features?.[0]?.properties;
        if (!p) return;
        new maplibregl.Popup()
          .setLngLat(e.lngLat)
          .setHTML(
            `<strong>${esc(p.nombre)}</strong><br/>${esc(p.total)} solicitud(es)` +
              `${p.criticos > 0 ? ` · <span style="color:#dc2626">${esc(p.criticos)} crítica(s)</span>` : ""}` +
              `${p.desactualizados > 0 ? `<br/>${esc(p.desactualizados)} desactualizada(s)` : ""}`,
          )
          .addTo(map);
      });
      map.on("mouseenter", "zonas-circulos", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "zonas-circulos", () => (map.getCanvas().style.cursor = ""));
    });

    return () => map.remove();
  }, []);

  return (
    <main className="flex h-screen flex-col">
      <header className="border-b px-4 py-3">
        <h1 className="text-lg font-bold">Mapa de estado · Puente</h1>
        <p className="text-xs text-gray-500">
          Necesidades agregadas por municipio. Sin datos personales. 🔴 crítica · 🟠 alta demanda · 🟡 activa.
        </p>
      </header>
      <div ref={contenedor} className="flex-1" />
    </main>
  );
}
