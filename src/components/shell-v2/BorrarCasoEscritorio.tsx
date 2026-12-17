"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { borrarCasoGuardado, hayTokenUsable, useTokenGuardado } from "./caso-guardado";
import { esRutaConMiCaso } from "./navegacion";

/**
 * Qué se borra y qué NO: la confirmación no debe prometer más (ni menos) de lo que hace. Es la
 * versión "equipo" del texto de la barra inferior; ambas descansan en la misma función de dominio.
 */
export const TEXTO_CONFIRMAR_BORRADO_ESCRITORIO =
  "Se borra el enlace guardado en este equipo y cualquier solicitud que hayas escrito sin enviar. Si no lo copiaste, no podrás volver a tu caso desde aquí. El caso en Puente no se borra.";
export const TEXTO_BORRADO_LISTO_ESCRITORIO = "Listo. Se borró el caso guardado en este equipo y el borrador sin enviar. El caso en Puente no se borró.";

type Fase = "confirmar" | "hecho";

/**
 * "Borrar mi caso" para escritorio (la barra inferior móvil tiene la suya y está oculta desde `md`):
 * en un computador compartido era imposible quitar el caso recordado.
 *
 * Se muestra bajo las MISMAS condiciones que la franja móvil (hay un caso guardado y la ruta es de
 * `esRutaConMiCaso`), sin decidir nada nuevo sobre dónde aparece "Mi caso".
 *
 * Usa `<dialog>` modal nativo: el navegador da Escape, fondo inerte y foco atrapado. El foco inicial
 * va a "Cancelar" (la opción segura: Enter por reflejo no borra). Al borrar, el botón que abrió el
 * diálogo desaparece, así que el foco no puede volver a él: se enfoca el botón "Cerrar" del aviso y,
 * al cerrar, el contenido principal (si no, el foco caería al <body> y el teclado perdería su lugar).
 */
export function BorrarCasoEscritorio() {
  const pathname = usePathname() ?? "";
  // El hook va SIEMPRE, antes de decidir: llamarlo tras un `&&` cambia el orden de hooks al navegar entre rutas (React #311).
  const token = useTokenGuardado();
  const hayCaso = esRutaConMiCaso(pathname) && hayTokenUsable(token);
  const dialogo = useRef<HTMLDialogElement>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const [fase, setFase] = useState<Fase>("confirmar");

  // Tras borrar, los botones de la confirmación se desmontan: el foco se lleva explícitamente a "Cerrar".
  useEffect(() => {
    if (fase === "hecho") botonCerrar.current?.focus();
  }, [fase]);

  function abrir() {
    setFase("confirmar");
    dialogo.current?.showModal();
  }

  function alCerrar() {
    if (fase !== "hecho") return; // cancelado: el navegador ya devuelve el foco al botón que abrió
    const principal = document.getElementById("contenido");
    if (principal) {
      principal.tabIndex = -1;
      principal.focus({ preventScroll: true });
    }
  }

  function borrar() {
    borrarCasoGuardado(); // misma función que la barra inferior móvil
    setFase("hecho");
  }

  return (
    <div className="hidden md:block">
      {hayCaso && (
        <button
          type="button"
          onClick={abrir}
          className="inline-flex min-h-11 items-center rounded-lg px-3 text-base font-semibold text-tinta-2 hover:bg-hueso"
        >
          Borrar mi caso
        </button>
      )}
      <dialog
        ref={dialogo}
        onClose={alCerrar}
        aria-labelledby="borrar-caso-titulo"
        className="m-auto w-full max-w-md rounded-2xl border-2 border-linea bg-papel p-6 text-tinta-2 shadow-elev-4 backdrop:bg-black/50"
      >
        <h2 id="borrar-caso-titulo" className="text-lg font-bold">
          {fase === "confirmar" ? "¿Borrar tu caso de este equipo?" : "Caso borrado de este equipo"}
        </h2>
        {fase === "confirmar" ? (
          <>
            <p className="mt-2 text-base">{TEXTO_CONFIRMAR_BORRADO_ESCRITORIO}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {/* autoFocus: showModal() enfoca el primer elemento con este atributo; aquí, la opción segura. */}
              <button
                type="button"
                autoFocus
                onClick={() => dialogo.current?.close()}
                className="min-h-11 flex-1 rounded-lg border-2 border-linea px-4 text-base font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={borrar}
                className="min-h-11 flex-1 rounded-lg border-2 border-linea bg-hueso px-4 text-base font-semibold"
              >
                Sí, borrar de este equipo
              </button>
            </div>
          </>
        ) : (
          <>
            <p role="status" className="mt-2 text-base">
              {TEXTO_BORRADO_LISTO_ESCRITORIO}
            </p>
            <div className="mt-4">
              <button
                ref={botonCerrar}
                type="button"
                onClick={() => dialogo.current?.close()}
                className="min-h-11 w-full rounded-lg border-2 border-linea px-4 text-base font-semibold"
              >
                Cerrar
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
