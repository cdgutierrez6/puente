"use client";

import { useState } from "react";
import { ESCENARIOS, type EscenarioId, type SubescenarioVehiculo } from "@/content/atrapado/chips";
import type { ClaveVista, GuiaAtrapadoPreparada } from "./guia-atrapado";
import {
  AYUDA_DONDE_ESTAS,
  BOTON_VOLVER_A_OPCIONES,
  TEXTO_SIN_CONSEJOS_EXTRA,
  TITULO_DONDE_ESTAS,
  TITULO_HAZ_ESTO,
} from "./textos";

const CLASE_CHIP =
  "flex min-h-[56px] w-full items-center rounded-[12px] border-2 px-4 text-left text-base font-semibold border-[var(--color-accion,#0b5563)] focus-visible:outline-2 focus-visible:outline-offset-2";

/**
 * "Haz esto ahora" + "¿Dónde estás?". Todo el texto llega YA resuelto desde el servidor
 * (`prepararGuiaAtrapado`): aquí solo se elige una vista. Sin JavaScript se ve la vista inicial
 * (la tarjeta y la llamada); elegir escenario necesita JavaScript, pero NO necesita red.
 */
export function HazEstoAhora({ guia }: { guia: GuiaAtrapadoPreparada }) {
  const [escenario, setEscenario] = useState<EscenarioId | null>(null);
  const [vehiculo, setVehiculo] = useState<SubescenarioVehiculo | null>(null);

  const clave: ClaveVista = escenario === null ? "inicio" : escenario === "vehiculo" && vehiculo ? `vehiculo/${vehiculo}` : escenario;
  const vista = guia.vistas[clave];

  const lineas = vista.mostrarTarjeta ? guia.lineasTarjeta : [];

  const volver = () => {
    setEscenario(null);
    setVehiculo(null);
  };

  return (
    <>
      <section aria-labelledby="titulo-haz-esto" className="space-y-3">
        <h2 id="titulo-haz-esto" className="text-2xl font-bold">
          {TITULO_HAZ_ESTO}
        </h2>
        {lineas.length > 0 ? (
          <>
            <ul className="list-disc space-y-2 pl-6 text-xl">
              {lineas.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="text-base">{guia.rotuloTarjeta}</p>
          </>
        ) : (
          <p className="text-xl">{vista.mostrarTarjeta ? guia.sinTarjeta : guia.lineaLlamar}</p>
        )}
      </section>

      <section aria-labelledby="titulo-donde" className="space-y-3">
        <h2 id="titulo-donde" className="text-xl font-bold">
          {TITULO_DONDE_ESTAS}
        </h2>

        {escenario === null ? (
          <>
            <p className="text-base">{AYUDA_DONDE_ESTAS}</p>
            <ul className="space-y-2">
              {ESCENARIOS.map((e) => (
                <li key={e.id}>
                  <button type="button" className={CLASE_CHIP} onClick={() => setEscenario(e.id)}>
                    {e.etiqueta}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="space-y-3" role="region" aria-live="polite">
            <p className="text-lg font-semibold">{ESCENARIOS.find((e) => e.id === escenario)?.etiqueta}</p>
            {vista.pregunta && (
              <>
                <p className="text-base">{vista.pregunta.texto}</p>
                <ul className="space-y-2">
                  {vista.pregunta.opciones.map((o) => (
                    <li key={o.id}>
                      <button type="button" className={CLASE_CHIP} onClick={() => setVehiculo(o.id as SubescenarioVehiculo)}>
                        {o.etiqueta}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {vista.consejos.length > 0 && (
              <ul className="list-disc space-y-2 pl-6 text-xl">
                {vista.consejos.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            )}
            {vista.soloLlamar && <p className="text-xl">{vista.soloLlamar}</p>}
            {!vista.pregunta && !vista.soloLlamar && vista.consejos.length === 0 && (
              <p className="text-lg">{guia.lineasTarjeta.length > 0 ? TEXTO_SIN_CONSEJOS_EXTRA : guia.sinTarjeta}</p>
            )}
            <button type="button" className={CLASE_CHIP} onClick={volver}>
              {BOTON_VOLVER_A_OPCIONES}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
