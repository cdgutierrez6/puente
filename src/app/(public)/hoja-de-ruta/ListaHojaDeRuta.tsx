"use client";

import { useState } from "react";
import {
  ETIQUETA_ESTADO_ITEM,
  HOJA_DE_RUTA,
  ORDEN_AREAS,
  ORDEN_ESTADOS,
  TITULO_AREA,
  itemsPorArea,
  urlEvidencia,
  type EstadoItem,
} from "@/content/hoja-de-ruta";

/**
 * El estado no se comunica solo con color (WCAG 1.4.1): cada insignia lleva su palabra y un
 * símbolo. Ningún estado usa rojo: el rojo queda reservado a la emergencia.
 */
const CLASE_ESTADO: Record<EstadoItem, string> = {
  hecho: "border-green-800 bg-green-50 text-green-900",
  "en-curso": "border-amber-800 bg-amber-50 text-amber-950",
  "no-existe": "border-gray-700 bg-gray-100 text-gray-900",
};
const SIMBOLO_ESTADO: Record<EstadoItem, string> = { hecho: "✓", "en-curso": "◐", "no-existe": "○" };

/** Resumen por estado (los conteos salen de los datos) que además filtra la lista. */
export function ListaHojaDeRuta() {
  const [estado, setEstado] = useState<EstadoItem | null>(null);
  const opciones = [null, ...ORDEN_ESTADOS];

  return (
    <>
      <div role="group" aria-label="Filtrar por estado" className="mt-6 flex flex-wrap gap-2">
        {opciones.map((o) => {
          const activo = estado === o;
          const cuantos = HOJA_DE_RUTA.filter((i) => o === null || i.estado === o).length;
          return (
            <button
              key={o ?? "todo"}
              type="button"
              aria-pressed={activo}
              onClick={() => setEstado(o)}
              className={`min-h-11 rounded-full border-2 px-4 text-sm font-semibold ${
                activo ? "border-gray-900 bg-gray-900 text-white" : "border-gray-400 bg-white text-gray-900"
              }`}
            >
              {o === null ? "Todo" : ETIQUETA_ESTADO_ITEM[o]}: {cuantos}
            </button>
          );
        })}
      </div>

      {ORDEN_AREAS.map((area) => {
        const items = itemsPorArea(area).filter((i) => estado === null || i.estado === estado);
        if (items.length === 0) return null;
        const idTitulo = `area-${area}`;
        return (
          <section key={area} aria-labelledby={idTitulo} className="mt-10">
            <h2 id={idTitulo} className="text-2xl font-bold">
              {TITULO_AREA[area]}
            </h2>
            <ul className="mt-4 space-y-3">
              {items.map((item) => (
                <li key={item.id} id={item.id} className="rounded-control border border-gray-200 bg-white p-4 shadow-elev-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{item.titulo}</h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${CLASE_ESTADO[item.estado]}`}
                    >
                      <span aria-hidden="true">{SIMBOLO_ESTADO[item.estado]}</span>
                      {ETIQUETA_ESTADO_ITEM[item.estado]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-700">{item.detalle}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-1 text-sm text-gray-800">
                    <span className="font-semibold">Evidencia: </span>
                    {item.evidencia.map((e, i) => (
                      <span key={e.ruta} className="inline-flex items-center gap-1">
                        {i > 0 ? " · " : null}
                        <a href={urlEvidencia(e.ruta)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2">
                          {e.etiqueta}
                          <span className="sr-only"> (se abre en una pestaña nueva)</span>
                        </a>
                      </span>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
