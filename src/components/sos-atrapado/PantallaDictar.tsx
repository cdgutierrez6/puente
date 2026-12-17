"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { clasesBoton } from "@/components/ui";
import { CHIPS_HERIDOS, CHIPS_PELIGROS, CHIPS_PERSONAS } from "@/content/atrapado/chips";
import { hayUbicacionOReferencia, leerFragmento, limpiarTelefono, type DatosDictado } from "./datos-compartidos";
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

/** Textos de esta pantalla (no están en textos.ts: ese archivo lo edita otra tarea). Un test los revisa. */
export const AVISO_DATOS_DEL_ENLACE =
  "Estos datos vienen del enlace que abriste, no son de Puente. Revísalos antes de leerlos. Al recargar la pantalla se borran.";
export const AVISO_DATOS_IGNORADOS = "Una parte del enlace no era válida y no se muestra.";

/** Un fragmento real mide ~200 caracteres; más de esto es un enlace fabricado y se ignora entero. */
const MAX_LARGO_FRAGMENTO = 600;
const MAX_REFERENCIA_MOSTRADA = 80;
/** Letras (con tildes), números, espacio y la puntuación de una dirección colombiana ("Calle 45 # 23-10, piso 2"). */
const PATRON_REFERENCIA = /^[\p{L}\p{N} .,#°\-/():]+$/u;
/** Un teléfono es dígitos con un "+" opcional al inicio, de 7 a 15 (el máximo internacional). */
const PATRON_TELEFONO = /^\+?\d{7,15}$/;

export interface DatosDelEnlace {
  datos: DatosDictado;
  /** Cuántos datos del enlace no pasaron la validación y se ignoraron. */
  descartados: number;
}

/**
 * Lee el fragmento y lo deja más estricto que `leerFragmento`: esta pantalla pone los datos en
 * letra enorme bajo el nombre de Puente, así que un enlace fabricado no puede mostrar un mensaje
 * propio ni un teléfono que parezca de Puente.
 *  - Referencia: solo caracteres de una dirección; sin enlaces, "@", "<", ">" ni números largos
 *    (un teléfono escondido en la dirección). Máx. 80 caracteres.
 *  - Teléfono: solo dígitos y "+", de 7 a 15; algo más corto (p. ej. un "123" falso) se descarta.
 *  - Fragmento enorme: se ignora entero.
 * Lo demás (Plus Code, chips, fechas) ya lo valida `leerFragmento`, con listas cerradas.
 */
export function leerDatosDelEnlace(fragmento: string): DatosDelEnlace {
  if (fragmento.length > MAX_LARGO_FRAGMENTO) return { datos: {}, descartados: 1 };
  const datos = leerFragmento(fragmento);
  let descartados = 0;

  if (datos.referencia !== undefined && !referenciaAceptable(datos.referencia)) {
    delete datos.referencia;
    descartados += 1;
  }
  // `leerFragmento` recorta a 15 caracteres: un número más largo quedaría truncado y sería OTRO número.
  const telefonoCrudo = new URLSearchParams(fragmento.replace(/^#/, "")).get("w") ?? "";
  if (datos.telefono !== undefined && (!PATRON_TELEFONO.test(datos.telefono) || limpiarTelefono(telefonoCrudo) !== telefonoCrudo.replace(/\s/g, ""))) {
    delete datos.telefono;
    descartados += 1;
  }
  return { datos, descartados };
}

function referenciaAceptable(texto: string): boolean {
  if (texto.length > MAX_REFERENCIA_MOSTRADA || !PATRON_REFERENCIA.test(texto)) return false;
  if (/https?|www\.|\.(com|co|net|org|me)\b/i.test(texto)) return false;
  // Una dirección tiene números cortos; 7 dígitos seguidos o 10 en total parecen un teléfono.
  return !/\d{7,}/.test(texto) && texto.replace(/\D/g, "").length < 10;
}

/**
 * Toma el fragmento de la dirección UNA vez y lo borra del historial del navegador
 * (`history.replaceState`), para que la ubicación y el teléfono no queden en el historial, en
 * sugerencias de la barra de direcciones ni en lo que se comparta de la pestaña. Queda solo en
 * memoria de esta pantalla. Efecto a propósito: si se recarga, los datos ya no están.
 * Una lectura vacía no pisa lo ya capturado (el modo estricto de React corre el efecto dos veces).
 */
function useFragmentoDelEnlace(): string {
  const [fragmento, setFragmento] = useState("");
  useEffect(() => {
    const capturar = () => {
      const hash = window.location.hash;
      if (!hash) return;
      setFragmento(hash);
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    };
    capturar();
    window.addEventListener("hashchange", capturar);
    return () => window.removeEventListener("hashchange", capturar);
  }, []);
  return fragmento;
}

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
 * Lee el fragmento de la dirección (nunca llega al servidor), lo borra del historial y NO guarda nada.
 */
export function PantallaDictar({ pais }: { pais: string }) {
  const fragmento = useFragmentoDelEnlace();
  const minuto = useSyncExternalStore(suscribirAlReloj, minutoActual, () => 0);
  const { datos: d, descartados }: DatosDelEnlace = leerDatosDelEnlace(fragmento);

  if (!hayUbicacionOReferencia(d)) {
    return (
      <div className="space-y-4">
        {descartados > 0 && <p className="text-base">{AVISO_DATOS_IGNORADOS}</p>}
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
      <p className="text-base font-semibold">{AVISO_DATOS_DEL_ENLACE}</p>
      {descartados > 0 && <p className="text-base">{AVISO_DATOS_IGNORADOS}</p>}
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
