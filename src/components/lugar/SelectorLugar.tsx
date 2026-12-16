"use client";

import { useState } from "react";
import { Boton, Campo, Icono } from "@/components/ui";
import { idAyuda, idError } from "@/components/ui/Campo";
import { unir } from "@/components/ui/clases";
import { ComboboxLugar } from "./ComboboxLugar";
import { modoSelector, UMBRAL_SELECT_NATIVO } from "./modo";
import { SelectNativoLugar } from "./SelectNativoLugar";
import { TEXTO_LUGAR, textoSugerencia } from "./texto";
import type { LugarElegido, OpcionLugar } from "./tipos";

interface Props {
  /** Base de los ids de etiqueta, ayuda y error: único en la página. */
  nombre: string;
  etiqueta: string;
  opciones: readonly OpcionLugar[];
  valor: LugarElegido | null;
  onCambio: (v: LugarElegido | null) => void;
  ayuda?: string;
  /** Mensaje ya redactado en palabras (qué pasó y qué hacer). */
  error?: string;
  /** La lista aún se está pidiendo. "No encuentro mi lugar" sigue disponible. */
  cargando?: boolean;
  /** La lista no se pudo cargar. Con `onReintentar` se ofrece volver a pedirla. */
  falloCarga?: boolean;
  onReintentar?: () => void;
  /**
   * Lugar sugerido por la ubicación (ver `sugerirLugar`, resuelto en el dispositivo). Nunca se
   * elige solo: se pregunta "¿es ese?". Se ignora si ya hay algo elegido.
   */
  sugerencia?: OpcionLugar | null;
  /** Solo para pruebas y casos especiales; por defecto `UMBRAL_SELECT_NATIVO`. */
  umbralSelectNativo?: number;
  className?: string;
}

/**
 * Elegir un lugar de una lista (país, departamento o municipio) SIN tener que escribir.
 *
 * - Hasta ~50 opciones: <select> nativo. Más: combobox con filtro sin tildes.
 * - "No encuentro mi lugar" existe SIEMPRE (lista vacía, cargando o caída incluidas) y no pide
 *   nada: la referencia es opcional. Quien no encuentra su lugar no se queda sin salida.
 * - El prefill es una pregunta, no una elección; y no usa la red.
 *
 * Reutiliza la normalización del combobox de municipios v1 (`ComboboxMunicipio` sigue intacto).
 */
export function SelectorLugar(p: Props) {
  const modo = modoSelector(p.opciones.length, p.umbralSelectNativo ?? UMBRAL_SELECT_NATIVO);
  const [sugerenciaDescartada, setSugerenciaDescartada] = useState(false);
  const mostrarSugerencia = Boolean(p.sugerencia) && !p.valor && !sugerenciaDescartada;

  const descritoPor = [p.ayuda && idAyuda(p.nombre), p.error && idError(p.nombre)].filter(Boolean).join(" ") || undefined;
  const comunes = {
    id: p.nombre,
    opciones: p.opciones,
    valor: p.valor,
    onCambio: p.onCambio,
    describedBy: descritoPor,
    invalido: Boolean(p.error),
    deshabilitado: false,
  };

  return (
    <div className={unir("flex min-w-0 flex-col gap-2", p.className)}>
      <label htmlFor={p.nombre} className="text-base font-semibold">
        {p.etiqueta}
      </label>
      {p.ayuda && (
        <p id={idAyuda(p.nombre)} className="text-sm text-[var(--color-tinta-suave-2,#4a4740)]">
          {p.ayuda}
        </p>
      )}

      {mostrarSugerencia && p.sugerencia && (
        <div className="flex flex-col gap-2 rounded-[12px] border-2 border-[var(--color-accion,#0b5563)] p-3">
          <p className="text-base">{textoSugerencia(p.sugerencia.nombre)}</p>
          <div className="flex flex-col gap-2 min-[400px]:flex-row">
            <Boton
              onClick={() =>
                p.sugerencia && p.onCambio({ tipo: "opcion", codigo: p.sugerencia.codigo, nombre: p.sugerencia.nombre })
              }
            >
              {TEXTO_LUGAR.sugerenciaSi}
            </Boton>
            <Boton variante="secundario" onClick={() => setSugerenciaDescartada(true)}>
              {TEXTO_LUGAR.sugerenciaOtro}
            </Boton>
          </div>
        </div>
      )}

      {modo === "select" ? (
        <SelectNativoLugar {...comunes} />
      ) : (
        <ComboboxLugar {...comunes} cargando={Boolean(p.cargando)} falloCarga={Boolean(p.falloCarga)} />
      )}

      {p.cargando && (
        <p className="text-sm" aria-hidden="true">
          {TEXTO_LUGAR.cargando}
        </p>
      )}

      {p.falloCarga && (
        <div role="alert" className="flex flex-col gap-2 text-sm">
          <span className="flex items-start gap-1 font-semibold">
            <Icono nombre="advertencia" tamano={18} className="mt-0.5 shrink-0" />
            <span>{TEXTO_LUGAR.falloCarga}</span>
          </span>
          {p.onReintentar && (
            <Boton variante="secundario" onClick={p.onReintentar}>
              {TEXTO_LUGAR.reintentar}
            </Boton>
          )}
        </div>
      )}

      {p.valor?.tipo === "no-encuentro" && (
        <Campo
          nombre={`${p.nombre}-referencia`}
          etiqueta={TEXTO_LUGAR.referenciaEtiqueta}
          ayuda={TEXTO_LUGAR.referenciaAyuda}
          value={p.valor.referencia}
          maxLength={120}
          autoComplete="off"
          onChange={(e) => p.onCambio({ tipo: "no-encuentro", referencia: e.target.value })}
        />
      )}

      {p.error && (
        <p id={idError(p.nombre)} role="alert" className="flex items-start gap-1 text-sm font-semibold">
          <Icono nombre="advertencia" tamano={18} className="mt-0.5 shrink-0" />
          <span>{p.error}</span>
        </p>
      )}
    </div>
  );
}
