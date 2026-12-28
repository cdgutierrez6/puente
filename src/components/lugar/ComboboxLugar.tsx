"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CLASE_FOCO, claseAlto, unir } from "@/components/ui/clases";
import { filtrarOpciones } from "./filtro";
import { alPulsarTecla } from "./teclado";
import { anuncioLista, TEXTO_LUGAR } from "./texto";
import { VALOR_NO_ENCUENTRO, type LugarElegido, type OpcionLugar } from "./tipos";

interface Props {
  id: string;
  opciones: readonly OpcionLugar[];
  valor: LugarElegido | null;
  onCambio: (v: LugarElegido | null) => void;
  describedBy?: string;
  invalido: boolean;
  deshabilitado: boolean;
  cargando: boolean;
  falloCarga: boolean;
}

/**
 * Combobox con filtro (ARIA 1.2 "list autocomplete"): el foco se queda en el input y la fila activa
 * se expone con aria-activedescendant. La última fila de la lista es SIEMPRE "No encuentro mi
 * lugar", haya o no coincidencias: nadie queda atrapado por una lista que no lo incluye.
 * Para más de ~50 opciones; con menos se usa el select nativo (ver `modo.ts`).
 */
export function ComboboxLugar(p: Props) {
  const uid = useId();
  const listaId = `${uid}-lista`;
  const estadoId = `${uid}-estado`;
  const idFila = (i: number) => `${uid}-fila-${i}`;

  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);

  const elegidoNombre = p.valor?.tipo === "opcion" ? p.valor.nombre : p.valor?.tipo === "no-encuentro" ? TEXTO_LUGAR.noEncuentro : null;
  // Con algo elegido el input muestra el nombre; al editar se descarta la elección (ver onChange).
  const textoVisible = p.valor ? (elegidoNombre ?? "") : texto;

  const sugerencias = useMemo(() => (p.valor ? [] : filtrarOpciones(p.opciones, texto)), [p.opciones, p.valor, texto]);
  const total = sugerencias.length + 1; // +1: "No encuentro mi lugar"
  const desplegado = abierto && !p.valor;
  const activoReal = Math.min(activo, total - 1);

  // La lista va EN el flujo (no flota) para no tapar lo que sigue, p. ej. "Siguiente". Por eso un toque
  // fuera la cierra con `click` y no al perder el foco: cerrarla al bajar el dedo movería el botón antes
  // de que el toque llegue. Con teclado la cierra Tab (`alPulsarTecla`).
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!desplegado) return;
    const alTocarFuera = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || caja.current?.contains(e.target)) return;
      // La etiqueta del propio campo queda fuera de la caja, pero tocarla lo enfoca: no cierra.
      const control = e.target.closest("label")?.control;
      if (control && caja.current?.contains(control)) return;
      setAbierto(false);
    };
    document.addEventListener("click", alTocarFuera);
    return () => document.removeEventListener("click", alTocarFuera);
  }, [desplegado]);

  function elegirFila(i: number) {
    if (i === sugerencias.length) p.onCambio({ tipo: "no-encuentro", referencia: "" });
    else p.onCambio({ tipo: "opcion", codigo: sugerencias[i].codigo, nombre: sugerencias[i].nombre });
    setAbierto(false);
  }

  function alTeclear(e: React.KeyboardEvent<HTMLInputElement>) {
    const r = alPulsarTecla({ abierto: desplegado, activo: activoReal }, e.key, total);
    if (r.prevenirDefecto) e.preventDefault();
    setAbierto(r.estado.abierto);
    setActivo(r.estado.activo);
    if (r.efecto === "elegir-activo") elegirFila(r.estado.activo);
  }

  const anuncio = anuncioLista({
    cargando: p.cargando,
    falloCarga: p.falloCarga,
    elegido: elegidoNombre,
    abierto: desplegado,
    sugerencias: sugerencias.length,
  });

  return (
    <div
      ref={caja}
      className="min-w-0"
      onBlur={(e) => {
        // Solo al pasar a otro campo (lector de pantalla, selector del sistema): a un botón, ver arriba.
        if (e.relatedTarget?.matches("input:not([type=radio], [type=checkbox]), select, textarea") && !e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
      }}
    >
      <input
        id={p.id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={desplegado}
        aria-controls={listaId}
        aria-activedescendant={desplegado && activoReal >= 0 ? idFila(activoReal) : undefined}
        aria-invalid={p.invalido || undefined}
        aria-describedby={[estadoId, p.describedBy].filter(Boolean).join(" ")}
        aria-busy={p.cargando}
        disabled={p.deshabilitado}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="next"
        placeholder={p.cargando ? TEXTO_LUGAR.cargando : TEXTO_LUGAR.escribe}
        value={textoVisible}
        onChange={(e) => {
          setTexto(e.target.value);
          p.onCambio(null);
          setAbierto(true);
          // Primera coincidencia resaltada: escribir "bog" + Enter elige sin buscar con el dedo.
          setActivo(0);
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={alTeclear}
        className={unir(
          "w-full min-w-0 rounded-[12px] border-2 bg-transparent px-3 text-base",
          claseAlto("normal"),
          p.invalido ? "border-[var(--color-emergencia,#b42318)]" : "border-[var(--color-linea,#6b665c)]",
          CLASE_FOCO,
        )}
      />

      <ul
        id={listaId}
        role="listbox"
        aria-label={TEXTO_LUGAR.listaEtiqueta}
        hidden={!desplegado}
        className="mt-1 max-h-72 overflow-auto rounded-[12px] border-2 border-[var(--color-linea,#6b665c)] bg-[var(--color-papel,#fbf8f3)] py-1 shadow-lg"
      >
        {[...sugerencias.map((o) => ({ clave: o.codigo, o })), { clave: VALOR_NO_ENCUENTRO, o: null }].map((fila, i) => (
          <li
            key={fila.clave}
            id={idFila(i)}
            role="option"
            aria-selected={i === activoReal}
            // mousedown no debe quitarle el foco al input (cerraría la lista antes del clic).
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => elegirFila(i)}
            onMouseMove={() => setActivo(i)}
            className={unir(
              "flex min-h-12 cursor-pointer items-center break-words px-3 py-2 text-base",
              fila.o === null && "border-t border-[var(--color-linea,#6b665c)] font-semibold",
              i === activoReal ? "bg-[var(--color-accion,#0b5563)] text-[var(--color-sobre-accion,#ffffff)]" : "text-inherit",
            )}
          >
            {fila.o === null ? (
              TEXTO_LUGAR.noEncuentro
            ) : (
              <span className="min-w-0">
                {fila.o.nombre}
                {fila.o.detalle && <span className="opacity-80"> — {fila.o.detalle}</span>}
              </span>
            )}
          </li>
        ))}
      </ul>

      <p id={estadoId} role="status" className="sr-only">
        {anuncio}
      </p>
    </div>
  );
}
