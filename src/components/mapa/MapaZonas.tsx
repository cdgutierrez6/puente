"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./mapa.css";
import { anchoMaximoDetalle, elegirAnclaPopup } from "./ancla-popup";
import { agruparZonas, resumenGrupo, type Grupo } from "./agrupar";
import { diametroPorTotal, estiloContenido, estiloGrupo, estiloInsignia, estiloMarcador } from "./marcador";
import { NIVELES, conteosZona, nivelDeZona, resumenZona, type ZonaMapa } from "./zonas";
import type { ConfigTiles } from "./tiles";

/**
 * Lienzo MapLibre. Cada zona (o grupo de zonas cercanas) es un <button> real (marcador DOM, no
 * capa de canvas): recibe foco con Tab, se activa con Enter/Espacio y tiene nombre accesible.
 * Se carga con next/dynamic (ssr:false) desde MapaPublico: MapLibre pesa ~800 kB y no debe
 * entrar al bundle inicial.
 *
 * Los marcadores se AGRUPAN por cercanía en pantalla (ver agrupar.ts): así nunca se solapan, que
 * era lo que los hacía inalcanzables y fallaba WCAG 2.5.8. Activar un grupo acerca el mapa.
 *
 * Popup y marcadores se construyen con nodos DOM y textContent (nunca HTML en cadena): el nombre
 * de la zona viene de datos y así no hay vector de XSS.
 */

/**
 * MapLibre calcula la URL de su worker con `import.meta.url`, y Turbopack lo reescribe a algo que
 * no es una URL http: el worker fallaba SIEMPRE ("Worker failed to load" en consola, también en
 * producción). Se le da la URL explícita: `new URL(ruta relativa, import.meta.url)` es el patrón
 * que Turbopack reconoce y emite como archivo estático propio. La ruta es relativa a node_modules
 * a propósito (no hay otra forma de que el empaquetador vea el archivo); si se mueve este
 * componente, `mapa-calidad.spec.ts` ("sin errores de consola") lo delata.
 */
maplibregl.setWorkerUrl(new URL("../../../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const CENTRO_COLOMBIA: [number, number] = [-73.5, 4.6];
const ZOOM_MAXIMO_AL_AJUSTAR = 9;
const ZOOM_MAXIMO_AL_ACERCAR_GRUPO = 13;
const MARGEN_AJUSTE_PX = 70;
const MARGEN_GRUPO_PX = 90;
const SEPARACION_POPUP_PX = 28;
const ANCHO_MAXIMO_POPUP_PX = 280;

/** Fondo que se ve mientras llegan los tiles (o si nunca llegan): neutro, no un lienzo roto. */
const COLOR_FONDO_MAPA = "#e5ebf0";

// Textos propios en español: MapLibre trae solo inglés y los botones del mapa son lo primero que
// lee un lector de pantalla.
const TEXTOS_MAPA = {
  "Popup.Close": "Cerrar detalle de la zona",
  "Map.Title": "Mapa interactivo de zonas",
  "Marker.Title": "Zona",
  "LogoControl.Title": "Logotipo de MapLibre",
  "NavigationControl.ZoomIn": "Acercar el mapa",
  "NavigationControl.ZoomOut": "Alejar el mapa",
  "NavigationControl.ResetBearing": "Orientar el mapa al norte",
  "AttributionControl.ToggleAttribution": "Mostrar u ocultar la atribución del mapa",
  "AttributionControl.MapFeedback": "Comentarios sobre el mapa",
  "CooperativeGesturesHandler.WindowsHelpText": "Usa Ctrl + rueda del ratón para acercar el mapa",
  "CooperativeGesturesHandler.MacHelpText": "Usa ⌘ + rueda del ratón para acercar el mapa",
  "CooperativeGesturesHandler.MobileHelpText": "Usa dos dedos para mover el mapa",
};

interface Props {
  zonas: readonly ZonaMapa[];
  tiles: Pick<ConfigTiles, "plantilla" | "atribucion">;
  /** Se llama una sola vez si el servidor de tiles no responde. */
  onFalloTiles: () => void;
}

function crearBotonZona(zona: ZonaMapa): HTMLElement {
  const nivel = nivelDeZona(zona);
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "marcador-zona";
  boton.setAttribute("aria-label", resumenZona(zona));
  Object.assign(boton.style, estiloMarcador(nivel, diametroPorTotal(zona.total)));
  const contenido = document.createElement("span");
  contenido.textContent = String(zona.total);
  Object.assign(contenido.style, estiloContenido(nivel));
  boton.append(contenido);
  return boton;
}

function crearBotonGrupo(grupo: Grupo): HTMLElement {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "marcador-zona";
  boton.setAttribute("aria-label", resumenGrupo(grupo));
  Object.assign(boton.style, estiloGrupo());
  boton.append(String(grupo.zonas.length));
  const insignia = document.createElement("span");
  insignia.setAttribute("aria-hidden", "true");
  Object.assign(insignia.style, estiloInsignia(grupo.nivel));
  boton.append(insignia);
  return boton;
}

/** MapLibre posiciona el elemento raíz con `transform`; el botón va dentro para poder girarlo (rombo). */
function envolver(boton: HTMLElement): HTMLElement {
  const raiz = document.createElement("div");
  raiz.className = "marcador-raiz";
  raiz.append(boton);
  return raiz;
}

/**
 * MapLibre hace tabulable el contenedor de cada marcador, pero el control real es el <button>
 * de dentro: sin esto Tab pararía dos veces por zona (una en un div mudo).
 */
function sinParadaDeTabulador(marcador: maplibregl.Marker): maplibregl.Marker {
  const raiz = marcador.getElement();
  raiz.removeAttribute("tabindex");
  raiz.removeAttribute("role");
  raiz.removeAttribute("aria-label");
  return marcador;
}

function crearContenidoPopup(zona: ZonaMapa): HTMLElement {
  const nivel = nivelDeZona(zona);
  const caja = document.createElement("div");
  const titulo = document.createElement("strong");
  titulo.textContent = zona.nombre;
  titulo.style.fontSize = "16px";

  const fila = document.createElement("div");
  fila.className = "mapa-popup-nivel";
  const muestra = document.createElement("span");
  muestra.setAttribute("aria-hidden", "true");
  Object.assign(muestra.style, estiloMarcador(nivel, 20), { cursor: "default", boxShadow: "none" });
  fila.append(muestra, NIVELES[nivel].etiqueta);

  const [total, ...otros] = conteosZona(zona);
  const lineaTotal = document.createElement("p");
  lineaTotal.className = "mapa-popup-detalle";
  lineaTotal.textContent = total;
  caja.append(titulo, fila, lineaTotal);
  if (otros.length > 0) {
    const lineaOtros = document.createElement("p");
    lineaOtros.className = "mapa-popup-detalle";
    lineaOtros.textContent = otros.join(", ");
    caja.append(lineaOtros);
  }
  return caja;
}

/** Crea el mapa con sus marcadores dentro de `el` y devuelve la función que lo destruye. */
function montarMapa(
  el: HTMLElement,
  zonas: readonly ZonaMapa[],
  tiles: Pick<ConfigTiles, "plantilla" | "atribucion">,
  alFallar: () => void,
): () => void {
    const limites = new maplibregl.LngLatBounds();
    zonas.forEach((z) => limites.extend([z.lng, z.lat]));

    const mapa = new maplibregl.Map({
      container: el,
      locale: TEXTOS_MAPA,
      // En móvil un mapa de 65dvh atrapa el scroll de la página: gestos cooperativos (dos dedos
      // para mover el mapa) dejan pasar el scroll normal con un dedo.
      cooperativeGestures: true,
      style: {
        version: 8,
        sources: {
          base: { type: "raster", tiles: [tiles.plantilla], tileSize: 256, attribution: tiles.atribucion },
        },
        layers: [
          { id: "fondo", type: "background", paint: { "background-color": COLOR_FONDO_MAPA } },
          {
            id: "base",
            type: "raster",
            source: "base",
            // Base desaturada y suave: los marcadores (rojo/naranja/amarillo) son lo único con
            // color fuerte, así el mapa se lee de un vistazo en vez de competir con la cartografía.
            paint: { "raster-saturation": -0.7, "raster-contrast": -0.1, "raster-brightness-min": 0.12 },
          },
        ],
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
      alFallar();
    });

    // Escape cierra el detalle abierto y devuelve el foco a su marcador (patrón de diálogo no modal).
    let abierto: { popup: maplibregl.Popup; boton: HTMLElement } | null = null;
    const alPulsarTecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !abierto) return;
      const { popup, boton } = abierto;
      popup.remove();
      boton.focus();
    };
    el.addEventListener("keydown", alPulsarTecla);

    let marcadores: maplibregl.Marker[] = [];
    let firma = "";

    /** Reagrupa según el zoom actual. Si los grupos no cambian no se toca el DOM (no se pierde el foco). */
    const dibujar = () => {
      const grupos = agruparZonas(zonas, (z) => mapa.project([z.lng, z.lat]), { zoom: mapa.getZoom() });
      const nuevaFirma = grupos.map((g) => g.id).join("|");
      if (nuevaFirma === firma) return;
      firma = nuevaFirma;

      marcadores.forEach((m) => m.remove());
      marcadores = grupos.map((g) => {
        if (g.zonas.length === 1) {
          const z = g.zonas[0];
          const boton = crearBotonZona(z);
          const popup = new maplibregl.Popup({ offset: SEPARACION_POPUP_PX, maxWidth: `${ANCHO_MAXIMO_POPUP_PX}px`, className: "mapa-popup" }).setDOMContent(
            crearContenidoPopup(z),
          );
          popup.on("open", () => {
            abierto = { popup, boton };
            const vecinos = grupos.filter((otro) => otro !== g).map((otro) => mapa.project([otro.lng, otro.lat]));
            const lienzo = { ancho: el.clientWidth, alto: el.clientHeight };
            popup.setMaxWidth(`${anchoMaximoDetalle(lienzo.ancho, SEPARACION_POPUP_PX, ANCHO_MAXIMO_POPUP_PX)}px`);
            const caja = popup.getElement(); // ya está en el DOM: se mide su tamaño real
            const detalle = { ancho: caja.offsetWidth, alto: caja.offsetHeight };
            popup.options.anchor = elegirAnclaPopup(mapa.project([z.lng, z.lat]), vecinos, lienzo, detalle, SEPARACION_POPUP_PX);
            popup.setOffset(SEPARACION_POPUP_PX); // repinta con el ancla elegida
          });
          popup.on("close", () => {
            if (abierto?.popup === popup) abierto = null;
          });
          return sinParadaDeTabulador(
            new maplibregl.Marker({ element: envolver(boton) }).setLngLat([z.lng, z.lat]).setPopup(popup).addTo(mapa),
          );
        }
        const boton = crearBotonGrupo(g);
        boton.addEventListener("click", () => {
          const caja = new maplibregl.LngLatBounds();
          g.zonas.forEach((z) => caja.extend([z.lng, z.lat]));
          mapa.fitBounds(caja, { padding: MARGEN_GRUPO_PX, maxZoom: ZOOM_MAXIMO_AL_ACERCAR_GRUPO });
        });
        return sinParadaDeTabulador(new maplibregl.Marker({ element: envolver(boton) }).setLngLat([g.lng, g.lat]).addTo(mapa));
      });
    };

    dibujar();
    mapa.on("zoomend", dibujar);
    mapa.on("resize", dibujar);

    return () => {
      el.removeEventListener("keydown", alPulsarTecla);
      marcadores.forEach((m) => m.remove());
      mapa.remove();
    };
}

export default function MapaZonas({ zonas, tiles, onFalloTiles }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  // Ref para no recrear el mapa si el padre pasa una función nueva en cada render.
  const alFallarTiles = useRef(onFalloTiles);
  useEffect(() => {
    alFallarTiles.current = onFalloTiles;
  });

  const { plantilla, atribucion } = tiles;
  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    return montarMapa(el, zonas, { plantilla, atribucion }, () => alFallarTiles.current());
  }, [zonas, plantilla, atribucion]);

  return <div ref={contenedor} className="h-full w-full" />;
}
