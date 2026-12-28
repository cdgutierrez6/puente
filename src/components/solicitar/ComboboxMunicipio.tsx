"use client";

import { useId, useMemo, useState } from "react";
import { MAX_SUGERENCIAS, MIN_CONSULTA_MUNICIPIO } from "./constantes";
import { claseCampo } from "./estilos";
import { buscarMunicipios, elegirMunicipio, type Municipio, type MunicipioElegido } from "./municipios";
import type { EstadoMunicipios } from "./useMunicipios";

interface Props {
  /** `id` del input: el formulario lo usa para llevar el foco al campo con error. */
  id: string;
  municipios: readonly Municipio[];
  estado: EstadoMunicipios;
  onReintentar: () => void;
  /** Texto visible en el campo. */
  valor: string;
  onValor: (texto: string) => void;
  /** Se llama con el municipio elegido, o con null cuando se edita el texto y la elección deja de valer. */
  onElegir: (m: MunicipioElegido | null) => void;
  seleccionado: MunicipioElegido | null;
  invalido: boolean;
  /** ids de ayuda/error ya existentes que deben leerse con el campo. */
  describedBy?: string;
}

/**
 * Combobox con autocompletado (patrón ARIA 1.2 "list autocomplete"), en lugar del <datalist>
 * nativo: el datalist no anuncia resultados en lector de pantalla de forma fiable, no filtra sin
 * tildes y en móvil se comporta distinto en cada navegador. Foco siempre en el input; la opción
 * activa se expone con aria-activedescendant.
 */
export function ComboboxMunicipio(p: Props) {
  const uid = useId();
  const listaId = `${uid}-lista`;
  const estadoId = `${uid}-estado`;
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);

  const sugerencias = useMemo(
    () => (p.seleccionado ? [] : buscarMunicipios(p.municipios, p.valor, MAX_SUGERENCIAS)),
    [p.municipios, p.valor, p.seleccionado],
  );
  const desplegado = abierto && sugerencias.length > 0;
  const idOpcion = (i: number) => `${uid}-op-${i}`;

  function elegir(m: Municipio) {
    const elegido = elegirMunicipio(m);
    p.onValor(elegido.etiqueta);
    p.onElegir(elegido);
    setAbierto(false);
  }

  function alTeclear(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (sugerencias.length === 0) return;
      e.preventDefault();
      const paso = e.key === "ArrowDown" ? 1 : -1;
      setAbierto(true);
      setActivo((a) => (a + paso + sugerencias.length) % sugerencias.length);
    } else if (e.key === "Enter" && desplegado) {
      // Solo se intercepta con la lista abierta: con ella cerrada, Enter envía el formulario como siempre.
      e.preventDefault();
      elegir(sugerencias[Math.min(activo, sugerencias.length - 1)]);
    } else if (e.key === "Escape" && desplegado) {
      e.preventDefault();
      setAbierto(false);
    }
  }

  let anuncio = "";
  if (p.estado === "cargando") anuncio = "Cargando municipios…";
  else if (p.estado === "error") anuncio = "No se pudo cargar la lista de municipios.";
  else if (p.seleccionado) anuncio = `Municipio elegido: ${p.valor}.`;
  else if (abierto && p.valor.trim().length >= MIN_CONSULTA_MUNICIPIO) {
    anuncio =
      sugerencias.length === 0
        ? "Sin resultados. Revisa cómo escribiste el municipio."
        : `${sugerencias.length} ${sugerencias.length === 1 ? "sugerencia" : "sugerencias"}. Usa las flechas para recorrerlas.`;
  }

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
      }}
    >
      <input
        id={p.id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={desplegado}
        aria-controls={listaId}
        aria-activedescendant={desplegado ? idOpcion(Math.min(activo, sugerencias.length - 1)) : undefined}
        aria-invalid={p.invalido || undefined}
        aria-describedby={[estadoId, p.describedBy].filter(Boolean).join(" ")}
        aria-busy={p.estado === "cargando"}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="next"
        placeholder={p.estado === "cargando" ? "Cargando municipios…" : "Escribe y elige de la lista…"}
        value={p.valor}
        onChange={(e) => {
          p.onValor(e.target.value);
          p.onElegir(null);
          setAbierto(true);
          setActivo(0);
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={alTeclear}
        className={claseCampo(p.invalido)}
      />

      <ul
        id={listaId}
        role="listbox"
        aria-label="Municipios sugeridos"
        hidden={!desplegado}
        className="absolute inset-x-0 z-20 mt-1 max-h-72 overflow-auto rounded-lg border border-gray-300 bg-white py-1 shadow-elev-2"
      >
        {sugerencias.map((m, i) => (
          <li
            key={m.codDane}
            id={idOpcion(i)}
            role="option"
            aria-selected={i === activo}
            // mousedown no debe quitarle el foco al input (cerraría la lista antes del click).
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => elegir(m)}
            onMouseMove={() => setActivo(i)}
            // El borde es el indicador de la opción activa en oscuro (el fondo solo da 2:1, WCAG 1.4.11);
            // en claro tiene el mismo color que el fondo. Transparente en las demás para no mover el texto.
            className={`flex min-h-11 cursor-pointer items-center border-2 px-2.5 text-base ${
              i === activo ? "border-gray-900 bg-gray-900 text-white" : "border-transparent text-gray-900"
            }`}
          >
            <span>
              {m.nombre} <span className={i === activo ? "text-gray-200" : "text-gray-600"}>— {m.depto}</span>
            </span>
          </li>
        ))}
      </ul>

      <p id={estadoId} role="status" className="sr-only">
        {anuncio}
      </p>

      {p.estado === "cargando" && (
        <p className="mt-1 text-xs text-gray-600" aria-hidden="true">
          Cargando municipios…
        </p>
      )}
      {p.estado === "error" && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <span>No se pudo cargar la lista de municipios. Revisa tu conexión.</span>
          <button
            type="button"
            onClick={p.onReintentar}
            className="min-h-11 rounded-lg border border-red-700 bg-white px-4 font-semibold text-red-800"
          >
            Reintentar
          </button>
        </div>
      )}
    </div>
  );
}
