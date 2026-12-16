"use client";

import { useMemo, useState } from "react";
import { agregarZona, type Zona } from "./registro-formulario";

export interface Municipio {
  codDane: string;
  nombre: string;
  depto: string;
}

export type EstadoMunicipios = "cargando" | "listo" | "error";

interface Props {
  municipios: readonly Municipio[];
  estado: EstadoMunicipios;
  zonas: readonly Zona[];
  alCambiar: (z: Zona[]) => void;
  alReintentar: () => void;
}

/**
 * Elige municipios de cobertura. El `useState` local es solo el texto que se está escribiendo;
 * la lista elegida vive en el wizard para que sobreviva al cambio de paso.
 */
export function SelectorZonas({ municipios, estado, zonas, alCambiar, alReintentar }: Props) {
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);

  const porEtiqueta = useMemo(() => {
    const m = new Map<string, string>();
    for (const mu of municipios) m.set(`${mu.nombre} — ${mu.depto}`, mu.codDane);
    return m;
  }, [municipios]);

  function agregar() {
    const siguientes = agregarZona(zonas, texto, porEtiqueta);
    if (siguientes.length === zonas.length) {
      setAviso(
        porEtiqueta.has(texto)
          ? "Ese municipio ya está en tu lista."
          : "Elige un municipio de la lista que aparece al escribir.",
      );
      return;
    }
    setAviso(null);
    alCambiar(siguientes);
    setTexto("");
  }

  return (
    <div>
      <label htmlFor="registro-zona" className="block text-sm font-medium">
        Municipios que cubre <span className="font-normal text-gray-500">(opcional)</span>
      </label>
      <p id="registro-zona-ayuda" className="mt-0.5 text-xs text-gray-500">
        Si no agregas ninguno, tu organización se considerará disponible para <strong>todo el país</strong>.
      </p>

      {estado === "cargando" && <p className="mt-2 text-sm text-gray-600">Cargando municipios…</p>}
      {estado === "error" && (
        <p role="alert" className="mt-2 rounded-control bg-amber-50 p-3 text-sm text-amber-900">
          No pudimos cargar la lista de municipios.{" "}
          <button type="button" onClick={alReintentar} className="font-semibold underline">
            Reintentar
          </button>
          . Puedes continuar sin ella, pero entonces quedarás como cobertura de todo el país.
        </p>
      )}

      <div className="mt-1 flex gap-2">
        <input
          id="registro-zona"
          list="registro-lista-municipios"
          value={texto}
          disabled={estado !== "listo"}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            // Enter aquí agrega el municipio; sin esto enviaría (o avanzaría) todo el formulario.
            if (e.key === "Enter") {
              e.preventDefault();
              agregar();
            }
          }}
          aria-describedby="registro-zona-ayuda"
          placeholder="Escribe y elige…"
          autoComplete="off"
          className="block w-full min-w-0 rounded-control border border-gray-400 bg-white p-3 text-base disabled:bg-gray-100"
        />
        <button
          type="button"
          onClick={agregar}
          disabled={estado !== "listo" || texto.trim() === ""}
          className="min-h-12 shrink-0 rounded-control border border-gray-400 px-4 text-sm font-medium disabled:opacity-50"
        >
          Agregar
        </button>
      </div>
      <datalist id="registro-lista-municipios">
        {municipios.map((m) => (
          <option key={m.codDane} value={`${m.nombre} — ${m.depto}`} />
        ))}
      </datalist>
      <p aria-live="polite" className="mt-1 text-sm text-red-700">
        {aviso}
      </p>

      {zonas.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Municipios elegidos">
          {zonas.map((z) => (
            <li key={z.cod} className="flex items-center gap-1 rounded-full bg-gray-100 py-1 pr-1 pl-3 text-sm">
              {z.label}
              <button
                type="button"
                onClick={() => alCambiar(zonas.filter((x) => x.cod !== z.cod))}
                aria-label={`Quitar ${z.label}`}
                className="grid size-8 place-items-center rounded-full"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
