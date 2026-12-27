"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icono } from "@/components/ui";
import { usePantallaBaja } from "@/lib/pantalla-baja";
import { ETIQUETA_EN_COLOMBIA } from "@/content/emergencia/cambiar-pais";
import { useHrefConPais, useNumeroDelShell, useNumeroSoloValeEnColombia } from "./useNumeroDelShell";
import { borrarCasoGuardado, hayTokenUsable, useTokenGuardado } from "./caso-guardado";
import { despejarAlEnfocar } from "./despejar-foco";
import { esRutaActiva, esRutaConMiCaso, esRutaPersonaAfectada, pestanasInferiores } from "./navegacion";

/** Alto de la barra (3.5rem) más el área segura de gestos; el espaciador y el scroll-padding lo comparten. */
const ALTO_BARRA = "calc(3.5rem + env(safe-area-inset-bottom))";

/**
 * Nombre de la variable CSS con el alto total de la barra (más la franja "borrar", si está). La leen
 * los pies sticky de pantallas móviles (`WizardSolicitud`); `barra-inferior-variable.test.ts` ata ambos nombres.
 */
export const VARIABLE_ALTO_BARRA = "--alto-barra-inferior";

/** Alto de la franja "borrar este caso" (44 px, el mínimo táctil): se suma al espaciador cuando está. */
const ALTO_FRANJA_BORRAR = "2.75rem";

/** Qué se borra y qué NO: la confirmación no debe prometer más (ni menos) de lo que hace. */
const TEXTO_CONFIRMAR_BORRADO =
  "Se borra el enlace guardado en este teléfono y cualquier solicitud que hayas escrito sin enviar. Si no lo copiaste, no podrás volver a tu caso desde aquí. El caso en Puente no se borra.";

/**
 * "Borrar este caso de este teléfono": quita el enlace guardado aquí (útil si el teléfono es
 * compartido o prestado). Pide confirmar porque, sin el enlace copiado, no se puede volver al
 * caso. NO borra nada en Puente: lo dice en pantalla para no prometer lo que no hace.
 */
function BorrarCasoEnEsteTelefono() {
  const [confirmando, setConfirmando] = useState(false);

  function borrar() {
    borrarCasoGuardado(); // misma función que el control de escritorio (CabeceraV2)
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
 * (`scroll-padding-bottom`, puesto por JS: v1 y las rutas sin barra no lo heredan). Eso no basta: el
 * navegador no desplaza un control que ya se ve A MEDIAS, así que además `despejarAlEnfocar` lo sube.
 *
 * En pantalla baja (`bajo:`) NO es fija: con la franja se llevaba un tercio del alto y tapaba títulos y el
 * botón de llamar. Barra y franja quedan al final de la página; llamar sigue en el aviso de arriba.
 */
export function BarraInferior() {
  const pathname = usePathname() ?? "";
  const numero = useNumeroDelShell();
  const lugar = useNumeroSoloValeEnColombia() ? ` ${ETIQUETA_EN_COLOMBIA}` : "";
  const conPais = useHrefConPais();
  const visible = esRutaPersonaAfectada(pathname);
  const guardado = useTokenGuardado();
  const pantallaBaja = usePantallaBaja();
  const fija = visible && !pantallaBaja; // solo si flota hay que reservarle hueco y despejar el foco
  // "Mi caso" (su enlace lleva el token) solo se pinta donde aporta: /seguimiento y /solicitar.
  const conMiCaso = esRutaConMiCaso(pathname);
  const token = conMiCaso ? guardado : null;
  const hayCasoGuardado = conMiCaso && hayTokenUsable(guardado);
  // La franja crece al abrir la confirmación (texto largo + 2 botones, más aún a 320 px): se MIDE en
  // vez de suponer 2.75rem, o taparía el último campo enfocado (WCAG 2.4.11).
  const franjaRef = useRef<HTMLDivElement>(null);
  const barraRef = useRef<HTMLElement>(null);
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
    if (!fija) return;
    const raiz = document.documentElement;
    raiz.style.scrollPaddingBottom = altoTotal;
    // Lo que se pega al borde inferior de la pantalla (el pie sticky del asistente) debe quedar ENCIMA de la
    // barra, no debajo: sin esto su botón principal queda tapado por "Ayuda · Mapa · Llamar".
    raiz.style.setProperty(VARIABLE_ALTO_BARRA, altoTotal);
    return () => {
      raiz.style.scrollPaddingBottom = "";
      raiz.style.removeProperty(VARIABLE_ALTO_BARRA);
    };
  }, [fija, altoTotal]);

  useEffect(() => {
    if (!fija) return;
    // Lo más alto de lo fijo abajo: la franja "borrar" si está, si no la barra.
    return despejarAlEnfocar(() => franjaRef.current ?? barraRef.current);
  }, [fija]);

  if (!visible) return null;

  return (
    <>
      <div aria-hidden="true" className="md:hidden bajo:hidden" style={{ height: altoTotal }} />
      {hayCasoGuardado && (
        <div
          ref={franjaRef}
          className="fixed inset-x-0 z-40 border-t border-linea-suave bg-papel md:hidden bajo:static"
          style={{ bottom: ALTO_BARRA }}
        >
          <BorrarCasoEnEsteTelefono />
        </div>
      )}
      <nav
        ref={barraRef}
        aria-label="Acciones rápidas"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-linea-suave bg-papel pb-[env(safe-area-inset-bottom)] shadow-elev-4 md:hidden bajo:static"
      >
        <ul className="m-0 flex list-none p-0">
          {pestanasInferiores(numero, token, conMiCaso).map((p) => {
            const activa = !p.esLlamada && esRutaActiva(pathname, p.href);
            return (
              <li key={p.clave} className="flex-1">
                <Link
                  href={conPais(p.href)}
                  aria-current={activa ? "page" : undefined}
                  aria-label={p.esLlamada ? `Llamar al ${numero}${lugar}` : undefined}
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
