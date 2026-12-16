"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icono } from "@/components/ui";
import { useNumeroDelShell } from "./useNumeroDelShell";
import { CLAVE_SEGUIMIENTO, olvidarCasoEnEsteTelefono } from "@/lib/almacen-seguimiento";
import { esRutaActiva, esRutaConMiCaso, esRutaPersonaAfectada, pestanasInferiores } from "./navegacion";

/** Alto de la barra (3.5rem) más el área segura de gestos; el espaciador y el scroll-padding lo comparten. */
const ALTO_BARRA = "calc(3.5rem + env(safe-area-inset-bottom))";

/** Lee el token de "Mi caso" de localStorage. En el servidor y en la hidratación vale null: sin desajuste. */
function suscribirseAlToken(alCambiar: () => void): () => void {
  window.addEventListener("storage", alCambiar);
  return () => window.removeEventListener("storage", alCambiar);
}
/** Alto de la franja "borrar este caso" (44 px, el mínimo táctil): se suma al espaciador cuando está. */
const ALTO_FRANJA_BORRAR = "2.75rem";

/** Qué se borra y qué NO: la confirmación no debe prometer más (ni menos) de lo que hace. */
const TEXTO_CONFIRMAR_BORRADO =
  "Se borra el enlace guardado en este teléfono. Si no lo copiaste, no podrás volver a tu caso desde aquí. El caso en Puente no se borra.";

const leerToken = (): string | null => {
  try {
    return window.localStorage.getItem(CLAVE_SEGUIMIENTO);
  } catch {
    return null; // navegación privada o almacenamiento bloqueado: simplemente no hay "Mi caso"
  }
};

/**
 * "Borrar este caso de este teléfono": quita el enlace guardado aquí (útil si el teléfono es
 * compartido o prestado). Pide confirmar porque, sin el enlace copiado, no se puede volver al
 * caso. NO borra nada en Puente: lo dice en pantalla para no prometer lo que no hace.
 */
function BorrarCasoEnEsteTelefono() {
  const [confirmando, setConfirmando] = useState(false);

  function borrar() {
    try {
      olvidarCasoEnEsteTelefono(window.localStorage);
    } catch {
      /* almacenamiento bloqueado: no había nada guardado que borrar */
    }
    // `storage` solo se dispara en OTRAS pestañas: se avisa a esta para que "Mi caso" desaparezca ya.
    window.dispatchEvent(new Event("storage"));
    setConfirmando(false);
  }

  if (!confirmando) {
    return (
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        className="min-h-11 w-full px-4 text-sm font-semibold text-tinta-2 underline underline-offset-4"
      >
        Borrar este caso de este teléfono
      </button>
    );
  }
  return (
    <div role="group" aria-label="Confirmar borrado" className="space-y-2 px-4 py-3 text-sm text-tinta-2">
      <p>{TEXTO_CONFIRMAR_BORRADO}</p>
      <div className="flex gap-2">
        <button type="button" onClick={borrar} className="min-h-11 flex-1 rounded-lg border-2 px-3 font-semibold">
          Sí, borrar de este teléfono
        </button>
        <button type="button" onClick={() => setConfirmando(false)} className="min-h-11 flex-1 px-3 font-semibold underline">
          Cancelar
        </button>
      </div>
    </div>
  );
}

/**
 * Barra inferior móvil de la persona afectada: Ayuda · Mapa · Mi caso (si hay, y solo en /seguimiento y /solicitar) · Llamar. Solo en
 * rutas de persona afectada y solo bajo `md`. No promete nada: son destinos, no estados.
 *
 * Al ser fija tapa el final de la página, y un elemento enfocado bajo ella incumpliría WCAG 2.4.11
 * (foco no oculto). Por eso reserva espacio (espaciador) y le dice al navegador cuánto desplazar
 * (`scroll-padding-bottom`, puesto por JS: v1 y las rutas sin barra no lo heredan).
 */
export function BarraInferior() {
  const pathname = usePathname() ?? "";
  const numero = useNumeroDelShell();
  const visible = esRutaPersonaAfectada(pathname);
  const guardado = useSyncExternalStore(suscribirseAlToken, leerToken, () => null);
  // "Mi caso" (su enlace lleva el token) solo se pinta donde aporta: /seguimiento y /solicitar.
  const conMiCaso = esRutaConMiCaso(pathname);
  const token = conMiCaso ? guardado : null;
  const hayCasoGuardado = conMiCaso && guardado !== null && guardado.trim() !== "";
  // La franja crece al abrir la confirmación (texto largo + 2 botones, más aún a 320 px): se MIDE en
  // vez de suponer 2.75rem, o taparía el último campo enfocado (WCAG 2.4.11).
  const franjaRef = useRef<HTMLDivElement>(null);
  const [altoFranjaPx, setAltoFranjaPx] = useState<number | null>(null);
  useEffect(() => {
    const franja = franjaRef.current;
    if (!hayCasoGuardado || !franja) {
      setAltoFranjaPx(null);
      return;
    }
    const medir = () => setAltoFranjaPx(franja.getBoundingClientRect().height);
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(medir);
    observador.observe(franja);
    return () => observador.disconnect();
  }, [hayCasoGuardado]);
  const altoFranja = altoFranjaPx !== null ? `${altoFranjaPx}px` : ALTO_FRANJA_BORRAR;
  const altoTotal = hayCasoGuardado ? `calc(${ALTO_BARRA} + ${altoFranja})` : ALTO_BARRA;

  useEffect(() => {
    if (!visible) return;
    const raiz = document.documentElement;
    raiz.style.scrollPaddingBottom = altoTotal;
    return () => {
      raiz.style.scrollPaddingBottom = "";
    };
  }, [visible, altoTotal]);

  if (!visible) return null;

  return (
    <>
      <div aria-hidden="true" className="md:hidden" style={{ height: altoTotal }} />
      {hayCasoGuardado && (
        <div
          ref={franjaRef}
          className="fixed inset-x-0 z-40 border-t border-linea-suave bg-papel md:hidden"
          style={{ bottom: ALTO_BARRA }}
        >
          <BorrarCasoEnEsteTelefono />
        </div>
      )}
      <nav
        aria-label="Acciones rápidas"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-linea-suave bg-papel pb-[env(safe-area-inset-bottom)] shadow-elev-4 md:hidden"
      >
        <ul className="m-0 flex list-none p-0">
          {pestanasInferiores(numero, token, conMiCaso).map((p) => {
            const activa = !p.esLlamada && esRutaActiva(pathname, p.href);
            return (
              <li key={p.clave} className="flex-1">
                <Link
                  href={p.href}
                  aria-current={activa ? "page" : undefined}
                  aria-label={p.esLlamada ? `Llamar al ${numero}` : undefined}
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
