"use client";

import { useEffect, useSyncExternalStore } from "react";
import { TEXTO_SIN_CONEXION } from "./textos";

function suscribir(avisar: () => void): () => void {
  window.addEventListener("online", avisar);
  window.addEventListener("offline", avisar);
  return () => {
    window.removeEventListener("online", avisar);
    window.removeEventListener("offline", avisar);
  };
}

/** Marca de los enlaces que, con JavaScript, abren su contenido en esta misma página. */
export const ATRIBUTO_EN_PAGINA = "data-en-pagina";

/**
 * Enlaces que sacarían de la página pidiendo red (internos o externos): los que no son un salto dentro
 * de ella, ni `tel:`/`sms:`, ni abren algo que ya está cargado (`ATRIBUTO_EN_PAGINA`). Retener estos últimos los dejaría muertos
 * justo sin señal, que es cuando hacen falta.
 */
export function necesitaRed(href: string, abreEnPagina = false): boolean {
  return !abreEnPagina && /^(\/|https?:)/i.test(href);
}

/**
 * Sin señal, tocar un enlace llevaba al error del navegador y se perdían los números de la pantalla.
 * Las páginas no se guardan para verlas sin red (el service worker solo tiene una pantalla de emergencia
 * de respaldo), así que aquí se avisa y se evita salir: no se guarda nada ni se hace
 * ninguna petición. Las llamadas (`tel:`) y los mensajes (`sms:`) pasan siempre.
 */
export function AvisoSinConexion() {
  const conectado = useSyncExternalStore(suscribir, () => navigator.onLine, () => true);

  useEffect(() => {
    if (conectado) return;
    const retener = (e: MouseEvent) => {
      const enlace = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!enlace || !necesitaRed(enlace.getAttribute("href") ?? "", enlace.hasAttribute(ATRIBUTO_EN_PAGINA))) return;
      e.preventDefault();
      e.stopPropagation();
      document.getElementById("aviso-sin-conexion")?.scrollIntoView({ block: "center" });
    };
    document.addEventListener("click", retener, true);
    return () => document.removeEventListener("click", retener, true);
  }, [conectado]);

  return (
    <div role="status">
      {!conectado && (
        <p id="aviso-sin-conexion" className="rounded-[12px] border-2 border-[var(--color-linea,#6b665c)] p-3 text-base font-semibold">
          {TEXTO_SIN_CONEXION}
        </p>
      )}
    </div>
  );
}
