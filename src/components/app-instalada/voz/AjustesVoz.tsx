"use client";

import { useSyncExternalStore } from "react";
import { Boton } from "@/components/ui";
import { detenerVoz, escuchar, guardarVozActiva, hayReconocimiento } from "./controlador";
import { AVISOS_VOZ, BOTON_ACTIVAR_VOZ, BOTON_DESACTIVAR_VOZ, BOTON_HABLAR, COMANDOS_VOZ, TEXTO_SIN_SOPORTE, TITULO_VOZ } from "./textos";
import { useVozActiva } from "./useVoz";

/** Activar o desactivar el modo voz. Apagado por defecto; el permiso se pide al tocar "Activar". */
export function AjustesVoz() {
  const activa = useVozActiva();
  const soportada = useSyncExternalStore(() => () => {}, hayReconocimiento, () => null);

  return (
    <section aria-labelledby="titulo-voz" className="space-y-3">
      <h2 id="titulo-voz" className="text-xl font-bold">
        {TITULO_VOZ}
      </h2>
      <ul className="list-disc space-y-1 pl-6 text-base">
        {AVISOS_VOZ.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
      <p className="text-base">{COMANDOS_VOZ}</p>
      {soportada === false && <p className="text-base font-semibold">{TEXTO_SIN_SOPORTE}</p>}
      {soportada && !activa && (
        <Boton
          variante="secundario"
          tamano="grande"
          anchoCompleto
          onClick={() => {
            guardarVozActiva(true);
            escuchar();
          }}
        >
          {BOTON_ACTIVAR_VOZ}
        </Boton>
      )}
      {soportada && activa && (
        <div className="space-y-2">
          <Boton tamano="grande" anchoCompleto onClick={escuchar}>
            {BOTON_HABLAR}
          </Boton>
          <Boton
            variante="secundario"
            anchoCompleto
            onClick={() => {
              guardarVozActiva(false);
              detenerVoz();
            }}
          >
            {BOTON_DESACTIVAR_VOZ}
          </Boton>
        </div>
      )}
    </section>
  );
}
