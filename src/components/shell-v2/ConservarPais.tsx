"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ATRIBUTO_EN_PAGINA } from "@/components/sos/AvisoSinConexion";
import { ATRIBUTO_CAMBIA_PAIS } from "@/content/emergencia/cambiar-pais";
import { useHrefConPais } from "./useNumeroDelShell";

/**
 * El país elegido acompaña a TODOS los enlaces internos, sin guardar nada en el teléfono: al tocar uno
 * que no lo lleva, se navega al mismo destino con `?pais=`. Un solo escucha en vez de tocar cada
 * enlace del sitio; los que ya lo traen (menú y barra, con `useHrefConPais`) pasan sin cambios.
 *
 * Escucha en `window` y en captura para ir ANTES que `<Link>`, que respeta `defaultPrevented`.
 * No interviene sin conexión (ahí manda `AvisoSinConexion`), ni en enlaces que abren en la misma
 * página, en otra pestaña o que sirven justamente para cambiar de país. Sin JavaScript no hay
 * propagación: cada página vuelve a Colombia, rotulada como tal.
 */
export function ConservarPais() {
  const router = useRouter();
  const conPais = useHrefConPais();

  useEffect(() => {
    const alTocar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !navigator.onLine) return;
      const enlace = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!enlace || enlace.hasAttribute("download") || (enlace.getAttribute("target") ?? "_self") !== "_self") return;
      if (enlace.hasAttribute(ATRIBUTO_EN_PAGINA) || enlace.hasAttribute(ATRIBUTO_CAMBIA_PAIS)) return;
      const href = enlace.getAttribute("href") ?? "";
      const destino = conPais(href);
      if (destino === href) return;
      e.preventDefault();
      router.push(destino);
    };
    window.addEventListener("click", alTocar, true);
    return () => window.removeEventListener("click", alTocar, true);
  });

  return null;
}
