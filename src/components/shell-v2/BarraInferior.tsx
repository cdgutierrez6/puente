"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { Icono } from "@/components/ui";
import { NUMERO_EMERGENCIA_SHELL } from "./BarraEmergencia";
import { CLAVE_SEGUIMIENTO, esRutaActiva, esRutaPersonaAfectada, pestanasInferiores } from "./navegacion";

/** Alto de la barra (3.5rem) más el área segura de gestos; el espaciador y el scroll-padding lo comparten. */
const ALTO_BARRA = "calc(3.5rem + env(safe-area-inset-bottom))";

/** Lee el token de "Mi caso" de localStorage. En el servidor y en la hidratación vale null: sin desajuste. */
function suscribirseAlToken(alCambiar: () => void): () => void {
  window.addEventListener("storage", alCambiar);
  return () => window.removeEventListener("storage", alCambiar);
}
const leerToken = (): string | null => {
  try {
    return window.localStorage.getItem(CLAVE_SEGUIMIENTO);
  } catch {
    return null; // navegación privada o almacenamiento bloqueado: simplemente no hay "Mi caso"
  }
};

/**
 * Barra inferior móvil de la persona afectada: Ayuda · Mapa · Mi caso (si hay) · Llamar. Solo en
 * rutas de persona afectada y solo bajo `md`. No promete nada: son destinos, no estados.
 *
 * Al ser fija tapa el final de la página, y un elemento enfocado bajo ella incumpliría WCAG 2.4.11
 * (foco no oculto). Por eso reserva espacio (espaciador) y le dice al navegador cuánto desplazar
 * (`scroll-padding-bottom`, puesto por JS: v1 y las rutas sin barra no lo heredan).
 */
export function BarraInferior() {
  const pathname = usePathname() ?? "";
  const visible = esRutaPersonaAfectada(pathname);
  const token = useSyncExternalStore(suscribirseAlToken, leerToken, () => null);

  useEffect(() => {
    if (!visible) return;
    const raiz = document.documentElement;
    raiz.style.scrollPaddingBottom = ALTO_BARRA;
    return () => {
      raiz.style.scrollPaddingBottom = "";
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <>
      <div aria-hidden="true" className="md:hidden" style={{ height: ALTO_BARRA }} />
      <nav
        aria-label="Acciones rápidas"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-linea-suave bg-papel pb-[env(safe-area-inset-bottom)] shadow-elev-4 md:hidden"
      >
        <ul className="m-0 flex list-none p-0">
          {pestanasInferiores(NUMERO_EMERGENCIA_SHELL, token).map((p) => {
            const activa = !p.esLlamada && esRutaActiva(pathname, p.href);
            return (
              <li key={p.clave} className="flex-1">
                <Link
                  href={p.href}
                  aria-current={activa ? "page" : undefined}
                  aria-label={p.esLlamada ? `Llamar al ${NUMERO_EMERGENCIA_SHELL}` : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-sm font-semibold ${
                    activa ? "bg-hueso text-accion underline decoration-2 underline-offset-4" : "text-tinta-2"
                  }`}
                >
                  <Icono nombre={p.icono} tamano={22} />
                  {p.etiqueta}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
