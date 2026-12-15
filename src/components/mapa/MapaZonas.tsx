"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { estiloContenido, estiloMarcador, diametroPorTotal } from "./marcador";
import { nivelDeZona, resumenZona, type ZonaMapa } from "./zonas";
import type { ConfigTiles } from "./tiles";

/**
 * Lienzo MapLibre. Cada zona es un <button> real (marcador DOM, no capa de canvas): recibe foco
 * con Tab, se activa con Enter/Espacio y tiene nombre accesible. Se carga con next/dynamic
 * (ssr:false) desde MapaPublico: MapLibre pesa ~800 kB y no debe entrar al bundle inicial.
 *
 * El popup se construye con nodos DOM y textContent (nunca HTML en cadena): el nombre de la zona
 * viene de datos y así no hay vector de XSS.
 */

const CENTRO_COLOMBIA: [number, number] = [-73.5, 4.6];
const ZOOM_MAXIMO_AL_AJUSTAR = 9;
const MARGEN_AJUSTE_PX = 70;

interface Props {
  zonas: readonly ZonaMapa[];
  tiles: Pick<ConfigTiles, "plantilla" | "atribucion">;
  /** Se llama una sola vez si el servidor de tiles no responde. */
  onFalloTiles: () => void;
}

function crearMarcador(zona: ZonaMapa): HTMLElement {
  const nivel = nivelDeZona(zona);
  // MapLibre posiciona el elemento raíz con `transform`; el botón va dentro para poder girarlo (rombo).
  const raiz = document.createElement("div");
  const boton = document.createElement("button");
  boton.type = "button";
  boton.setAttribute("aria-label", resumenZona(zona));
  Object.assign(boton.style, estiloMarcador(nivel, diametroPorTotal(zona.total)));
  const contenido = document.createElement("span");
  contenido.textContent = String(zona.total);
  Object.assign(contenido.style, estiloContenido(nivel));
  boton.append(contenido);
  raiz.append(boton);
  return raiz;
}

function crearContenidoPopup(zona: ZonaMapa): HTMLElement {
  const caja = document.createElement("div");
  const titulo = document.createElement("strong");
  titulo.textContent = zona.nombre;
  const detalle = document.createElement("p");
  detalle.style.margin = "4px 0 0";
  // Misma frase que el nombre accesible: sin repetir el nombre de la zona.
  detalle.textContent = resumenZona(zona).slice(zona.nombre.length + 2);
  caja.append(titulo, detalle);
  return caja;
}

export default function MapaZonas({ zonas, tiles, onFalloTiles }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  // Ref para no recrear el mapa si el padre pasa una función nueva en cada render.
  const alFallarTiles = useRef(onFalloTiles);
  useEffect(() => {
    alFallarTiles.current = onFalloTiles;
  });

  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;

    const limites = new maplibregl.LngLatBounds();
    zonas.forEach((z) => limites.extend([z.lng, z.lat]));

    const mapa = new maplibregl.Map({
      container: el,
      style: {
        version: 8,
        sources: {
          base: { type: "raster", tiles: [tiles.plantilla], tileSize: 256, attribution: tiles.atribucion },
        },
        layers: [{ id: "base", type: "raster", source: "base" }],
      },
      center: CENTRO_COLOMBIA,
      zoom: 4.5,
      ...(zonas.length > 0
        ? { bounds: limites, fitBoundsOptions: { padding: MARGEN_AJUSTE_PX, maxZoom: ZOOM_MAXIMO_AL_AJUSTAR } }
        : {}),
    });
    mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    let avisado = false;
    mapa.on("error", (e) => {
      // Solo el fondo importa aquí; un error de otra fuente no debe tapar los marcadores.
      if ((e as { sourceId?: string }).sourceId !== "base" || avisado) return;
      avisado = true;
      alFallarTiles.current();
    });

    const marcadores = zonas.map((z) =>
      new maplibregl.Marker({ element: crearMarcador(z) })
        .setLngLat([z.lng, z.lat])
        .setPopup(new maplibregl.Popup({ offset: 24 }).setDOMContent(crearContenidoPopup(z)))
        .addTo(mapa),
    );

    return () => {
      marcadores.forEach((m) => m.remove());
      mapa.remove();
    };
  }, [zonas, tiles.plantilla, tiles.atribucion]);

  return (
    <div
      ref={contenedor}
      className="h-full w-full"
    />
  );
}
