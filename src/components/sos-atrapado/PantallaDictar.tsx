"use client";

import { useSyncExternalStore } from "react";
import { clasesBoton } from "@/components/ui";
import { CHIPS_HERIDOS, CHIPS_PELIGROS, CHIPS_PERSONAS } from "@/content/atrapado/chips";
import { leerFragmento, hayUbicacionOReferencia, type DatosDictado } from "./datos-compartidos";
import { deletrearPlusCode } from "./deletrear";
import { horaDeLectura } from "./mensaje-atrapado";
import { rutaConPais } from "./rutas";
import {
  AYUDA_A4,
  BOTON_BUSCAR_DE_NUEVO,
  ETIQUETA_CODIGO_A4,
  ETIQUETA_COMO_SE_DICE,
  ETIQUETA_DONDE_ESTOY,
  ETIQUETA_HERIDOS_A4,
  ETIQUETA_PELIGROS_A4,
  ETIQUETA_PERSONAS_A4,
  ETIQUETA_PRECISION_A4,
  ETIQUETA_TELEFONO_A4,
  RUTAS_ATRAPADO,
  TEXTO_DELETREO_NO_OFICIAL,
  TEXTO_SIN_DATOS_A4,
  TITULO_SIN_DATOS_A4,
} from "./textos";

const suscribirAlFragmento = (avisar: () => void) => {
  window.addEventListener("hashchange", avisar);
  return () => window.removeEventListener("hashchange", avisar);
};
const fragmentoActual = () => window.location.hash;

/** Un minuto entero desde 1970; cambia cada 30 s para refrescar "hace N minutos". */
const suscribirAlReloj = (avisar: () => void) => {
  const id = setInterval(avisar, 30_000);
  return () => clearInterval(id);
};
const minutoActual = () => Math.floor(Date.now() / 60_000);

const nombre = (chips: readonly { id: string; etiqueta: string }[], id: string) => chips.find((c) => c.id === id)?.etiqueta ?? id;

function Linea({ etiqueta, children, traducir = true }: { etiqueta: string; children: React.ReactNode; traducir?: boolean }) {
  return (
    <div className="space-y-1 border-b-2 pb-4">
      <dt className="text-base font-semibold">{etiqueta}</dt>
      <dd translate={traducir ? undefined : "no"} className="text-3xl leading-snug font-bold break-words">
        {children}
      </dd>
    </div>
  );
}

function antiguedad(leidoEn: number, minuto: number): string {
  const min = Math.max(0, minuto - Math.floor(leidoEn / 60_000));
  const hora = horaDeLectura(leidoEn);
  if (minuto === 0) return `lectura de las ${hora}`;
  return min === 0 ? `lectura de las ${hora}, recién hecha` : `lectura de las ${hora}, hace ${min} ${min === 1 ? "minuto" : "minutos"}`;
}

/**
 * A4: las líneas en letra muy grande, para leerlas en voz alta a quien atienda la llamada.
 * Lee el fragmento de la dirección (nunca llega al servidor) y NO guarda nada.
 */
export function PantallaDictar({ pais }: { pais: string }) {
  const fragmento = useSyncExternalStore(suscribirAlFragmento, fragmentoActual, () => "");
  const minuto = useSyncExternalStore(suscribirAlReloj, minutoActual, () => 0);
  const d: DatosDictado = leerFragmento(fragmento);

  if (!hayUbicacionOReferencia(d)) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">{TITULO_SIN_DATOS_A4}</h2>
        <p className="text-xl">{TEXTO_SIN_DATOS_A4}</p>
        <a href={rutaConPais(RUTAS_ATRAPADO.ubicacion, pais)} className={clasesBoton("primario", "grande", true)}>
          {BOTON_BUSCAR_DE_NUEVO}
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-base">{AYUDA_A4}</p>
      <dl className="space-y-4">
        {d.referencia && <Linea etiqueta={ETIQUETA_DONDE_ESTOY}>{d.referencia}</Linea>}
        {d.plusCode && (
          <>
            <Linea etiqueta={ETIQUETA_CODIGO_A4} traducir={false}>
              <span className="font-mono tracking-widest">{d.plusCode}</span>
            </Linea>
            <Linea etiqueta={ETIQUETA_COMO_SE_DICE}>{deletrearPlusCode(d.plusCode)}</Linea>
          </>
        )}
        {(d.radioM !== undefined || d.leidoEn !== undefined) && (
          <Linea etiqueta={ETIQUETA_PRECISION_A4}>
            {d.radioM !== undefined && `Unos ${d.radioM} metros`}
            {d.radioM !== undefined && d.leidoEn !== undefined && ", "}
            {d.leidoEn !== undefined && antiguedad(d.leidoEn, minuto)}
          </Linea>
        )}
        {d.personas && <Linea etiqueta={ETIQUETA_PERSONAS_A4}>{nombre(CHIPS_PERSONAS, d.personas)}</Linea>}
        {d.heridos && <Linea etiqueta={ETIQUETA_HERIDOS_A4}>{nombre(CHIPS_HERIDOS, d.heridos)}</Linea>}
        {d.peligros && <Linea etiqueta={ETIQUETA_PELIGROS_A4}>{d.peligros.map((p) => nombre(CHIPS_PELIGROS, p)).join(", ")}</Linea>}
        {d.telefono && (
          <Linea etiqueta={ETIQUETA_TELEFONO_A4} traducir={false}>
            {d.telefono}
          </Linea>
        )}
      </dl>
      {d.plusCode && <p className="text-base">{TEXTO_DELETREO_NO_OFICIAL}</p>}
    </div>
  );
}
