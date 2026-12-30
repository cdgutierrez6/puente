"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Boton } from "@/components/ui";
import { estaInstalada } from "../instalacion";
import { leerPaisRecordado, paisConocido } from "../pais-recordado";
import { escucharAlAbrir, vozPermitidaEn } from "./al-abrir";
import { accionDeComando, botonesDeLlamada } from "./comandos";
import { decirEnVozAlta, detenerVoz, escuchar } from "./controlador";
import { BOTON_CERRAR_VOZ, BOTON_DETENER, BOTON_HABLAR, FALLOS_VOZ, TEXTO_ESCUCHANDO, TEXTO_VOZ_LISTA } from "./textos";
import { useEstadoVoz, useVozActiva } from "./useVoz";

function paisDeLaPantalla(): { pais: string | null; guardado: boolean } {
  const deUrl = new URLSearchParams(window.location.search).get("pais");
  const pais = paisConocido(deUrl, leerPaisRecordado());
  return { pais, guardado: !deUrl && pais !== null };
}

/** Lo que cambia los números de una pantalla: la ruta y `?pais=`. */
const lugarDe = (ruta: string, pais: string | null) => `${ruta}?${pais ?? ""}`;

/**
 * Panel del modo voz, en el layout raíz y SIN posición fija (no tapa el botón de llamar). Solo sale
 * en la app instalada con el modo activado, o mientras hay algo que mostrar de una escucha.
 */
export function PanelVoz() {
  const estado = useEstadoVoz();
  const activa = useVozActiva();
  const instalada = useSyncExternalStore(() => () => {}, estaInstalada, () => false);
  const router = useRouter();
  const ruta = usePathname() ?? "";
  const lugar = lugarDe(ruta, useSearchParams()?.get("pais") ?? null);
  const lugarAnterior = useRef(lugar);
  const destinoPropio = useRef<string | null>(null);

  useEffect(() => {
    void escucharAlAbrir(estaInstalada() && vozPermitidaEn(window.location.pathname));
    const ocultar = () => {
      if (document.visibilityState === "hidden") detenerVoz();
    };
    document.addEventListener("visibilitychange", ocultar);
    return () => document.removeEventListener("visibilitychange", ocultar);
  }, []);

  // Si la pantalla cambia por otra vía, lo dicho (y su botón de llamar) era del país anterior: se cierra.
  useEffect(() => {
    if (lugar === lugarAnterior.current) return;
    lugarAnterior.current = lugar;
    const loAbrioLaVoz = destinoPropio.current === lugar;
    destinoPropio.current = null;
    if (!loAbrioLaVoz) detenerVoz();
  }, [lugar]);

  // Se calcula una vez por cosa entendida (antes de navegar), no en cada cambio de dirección.
  const accion = useMemo(() => {
    if (estado.fase !== "entendido") return null;
    const { pais, guardado } = paisDeLaPantalla();
    return accionDeComando(estado.comando, pais, guardado);
  }, [estado]);

  useEffect(() => {
    if (!accion) return;
    decirEnVozAlta(accion.decir);
    if (accion.ruta) {
      const url = new URL(accion.ruta, window.location.origin);
      destinoPropio.current = lugarDe(url.pathname, url.searchParams.get("pais"));
      router.push(accion.ruta);
    }
  }, [accion, router]);

  if (!vozPermitidaEn(ruta) || (estado.fase === "inactivo" && !(activa && instalada))) return null;

  // En reposo ocupa una sola fila: no debe empujar hacia abajo el botón de llamar de la pantalla.
  const reposo = estado.fase === "inactivo";
  return (
    <section
      aria-label="Modo voz"
      className={`mx-auto w-full max-w-xl px-4 sm:px-6 ${reposo ? "flex justify-end py-1" : "space-y-2 border-b-2 py-2"}`}
    >
      <p role="status" className={reposo ? "sr-only" : "text-base"}>
        {estado.fase === "escuchando" && TEXTO_ESCUCHANDO}
        {estado.fase === "inactivo" && TEXTO_VOZ_LISTA}
        {estado.fase === "fallo" && FALLOS_VOZ[estado.motivo]}
        {estado.fase === "entendido" && accion?.decir}
      </p>
      {accion?.mostrarLlamada && <LlamadaGigante />}
      <div className="flex flex-wrap gap-2">
        {estado.fase === "escuchando" ? (
          <Boton variante="secundario" onClick={detenerVoz}>
            {BOTON_DETENER}
          </Boton>
        ) : (
          activa && (
            <Boton variante="secundario" onClick={escuchar}>
              {BOTON_HABLAR}
            </Boton>
          )
        )}
        {estado.fase !== "inactivo" && estado.fase !== "escuchando" && (
          <Boton variante="fantasma" onClick={detenerVoz}>
            {BOTON_CERRAR_VOZ}
          </Boton>
        )}
      </div>
    </section>
  );
}

/** Enlaces `tel:` reales: la persona toca. */
function LlamadaGigante() {
  return (
    <div className="space-y-2">
      {botonesDeLlamada(paisDeLaPantalla().pais ?? "CO").map(({ numero, texto }, i) => (
        <Boton key={numero} href={`tel:${numero}`} variante={i === 0 ? "emergencia" : "secundario"} tamano="grande" anchoCompleto icono="telefono" className={i === 0 ? "min-h-[80px]! text-xl" : undefined}>
          {texto}
        </Boton>
      ))}
    </div>
  );
}
