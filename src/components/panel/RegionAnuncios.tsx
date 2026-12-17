"use client";

import { useEffect, useState } from "react";
import { EVENTO_ANUNCIO, type Anuncio } from "./anuncios";

/** Un aviso de éxito se retira solo; uno de error se queda hasta la siguiente acción. */
const MS_VISIBLE_OK = 6_000;

/**
 * Las dos regiones existen SIEMPRE (vacías) porque un lector de pantalla solo anuncia cambios en
 * regiones que ya estaban en el DOM. Errores en `role="alert"` (asertivo), éxitos en `status`.
 */
export function RegionAnuncios() {
  const [ok, setOk] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    function alAnunciar(e: Event) {
      const { tipo, texto } = (e as CustomEvent<Anuncio>).detail;
      clearTimeout(temporizador);
      if (tipo === "error") {
        setOk("");
        setError(texto);
        return;
      }
      setError("");
      setOk(texto);
      temporizador = setTimeout(() => setOk(""), MS_VISIBLE_OK);
    }
    window.addEventListener(EVENTO_ANUNCIO, alAnunciar);
    return () => {
      window.removeEventListener(EVENTO_ANUNCIO, alAnunciar);
      clearTimeout(temporizador);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div role="status" aria-live="polite" className="contents">
        {ok && (
          <p className="pointer-events-auto rounded-xl bg-emerald-800 px-4 py-3 text-sm font-medium text-white shadow-elev-3">
            {ok}
          </p>
        )}
      </div>
      <div role="alert" className="contents">
        {error && (
          <p className="pointer-events-auto flex max-w-md items-start gap-3 rounded-xl bg-red-800 px-4 py-3 text-sm font-medium text-white shadow-elev-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="-my-2 -mr-2 min-h-11 min-w-11 shrink-0 rounded-lg px-2 underline"
            >
              Cerrar
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
