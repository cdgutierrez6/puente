"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { numerosDelShellPara } from "@/components/shell-v2/numero-del-shell";
import { Boton } from "@/components/ui";
import { etiquetaDeLugar } from "@/content/emergencia/nombre-pais";
import { estaInstalada } from "../instalacion";
import { leerPaisRecordado, paisConocido } from "../pais-recordado";
import { accionDeComando } from "./comandos";
import { decirEnVozAlta, detenerVoz, escuchar, leerVozActiva } from "./controlador";
import { BOTON_CERRAR_VOZ, BOTON_DETENER, BOTON_HABLAR, FALLOS_VOZ, TEXTO_ESCUCHANDO, TEXTO_VOZ_LISTA } from "./textos";
import { useEstadoVoz, useVozActiva } from "./useVoz";

const paisDeLaPantalla = () => paisConocido(new URLSearchParams(window.location.search).get("pais"), leerPaisRecordado());

let yaIntentoAlAbrir = false;

/** Al abrir la app instalada: escucha sola SOLO si el modo está activado y el permiso ya concedido. */
async function escucharAlAbrir(): Promise<void> {
  if (yaIntentoAlAbrir || !leerVozActiva() || !estaInstalada()) return;
  yaIntentoAlAbrir = true;
  try {
    const permiso = await navigator.permissions.query({ name: "microphone" as PermissionName });
    if (permiso.state === "granted") escuchar();
  } catch {
    // El navegador no deja consultar el permiso: queda el botón "Hablar".
  }
}

/**
 * Panel del modo voz, en el layout raíz y SIN posición fija (no tapa el botón de llamar). Solo sale
 * en la app instalada con el modo activado, o mientras hay algo que mostrar de una escucha.
 */
export function PanelVoz() {
  const estado = useEstadoVoz();
  const activa = useVozActiva();
  const instalada = useSyncExternalStore(() => () => {}, estaInstalada, () => false);
  const router = useRouter();

  useEffect(() => {
    void escucharAlAbrir();
    const ocultar = () => {
      if (document.visibilityState === "hidden") detenerVoz();
    };
    document.addEventListener("visibilitychange", ocultar);
    return () => document.removeEventListener("visibilitychange", ocultar);
  }, []);

  // Se calcula una vez por cosa entendida (antes de navegar), no en cada cambio de dirección.
  const accion = useMemo(() => (estado.fase === "entendido" ? accionDeComando(estado.comando, paisDeLaPantalla()) : null), [estado]);

  useEffect(() => {
    if (!accion) return;
    decirEnVozAlta(accion.decir);
    if (accion.ruta) router.push(accion.ruta);
  }, [accion, router]);

  if (estado.fase === "inactivo" && !(activa && instalada)) return null;

  return (
    <section aria-label="Modo voz" className="mx-auto w-full max-w-xl space-y-2 border-b-2 px-4 py-2 sm:px-6">
      <p role="status" className="text-base">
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

/** Enlaces `tel:` reales: la persona toca. Mismos números que el resto del sitio. */
function LlamadaGigante() {
  const codigo = paisDeLaPantalla() ?? "CO";
  return (
    <div className="space-y-2">
      {numerosDelShellPara(codigo).map((n, i) => (
        <Boton key={n} href={`tel:${n}`} variante={i === 0 ? "emergencia" : "secundario"} tamano="grande" anchoCompleto icono="telefono" className={i === 0 ? "min-h-[80px]! text-xl" : undefined}>
          {i === 0 ? `Llamar al ${n} (${etiquetaDeLugar(codigo)})` : `Llamar al ${n}`}
        </Boton>
      ))}
    </div>
  );
}
