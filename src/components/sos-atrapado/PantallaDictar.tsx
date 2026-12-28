"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ATRIBUTO_EN_PAGINA } from "@/components/sos/AvisoSinConexion";
import { MOTIVO_SIN_UBICACION } from "@/components/sos/textos";
import { Boton } from "@/components/ui";
import { CHIPS_HERIDOS, CHIPS_PELIGROS, CHIPS_PERSONAS } from "@/content/atrapado/chips";
import { hayUbicacionOReferencia, leerFragmento, limpiarTelefono, type DatosDictado } from "./datos-compartidos";
import { codificarPlusCode } from "@/lib/pluscode";
import { deletrearPlusCode } from "./deletrear";
import { horaDeLectura } from "./mensaje-atrapado";
import { rutaConPais } from "./rutas";
import {
  AYUDA_A4,
  BOTON_BUSCAR_DE_NUEVO,
  BOTON_ENVIAR_UBICACION,
  ETIQUETA_REFERENCIA,
  TEXTO_BUSCANDO,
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
import { useUbicacionConReferencia, type UbicacionConReferencia } from "./useLecturaUbicacion";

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
 * Qué datos se ponen en letra grande. Abierta por su dirección, manda el enlace; abierta dentro de la
 * página (`enPagina`), manda lo que la persona acaba de llenar: es SU ubicación, no la de un enlace viejo.
 */
export function elegirDatos(
  delEnlace: DatosDictado,
  propios: DatosDictado,
  enPagina: boolean,
): { datos: DatosDictado; delEnlace: boolean } | null {
  const enlace = hayUbicacionOReferencia(delEnlace) ? { datos: delEnlace, delEnlace: true } : null;
  const mios = hayUbicacionOReferencia(propios) ? { datos: propios, delEnlace: false } : null;
  return enPagina ? (mios ?? enlace) : (enlace ?? mios);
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

function Lineas({ d, minuto }: { d: DatosDictado; minuto: number }) {
  return (
    <>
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
    </>
  );
}

/**
 * A4: las líneas en letra muy grande, para leerlas en voz alta a quien atienda la llamada.
 * Los datos salen, en este orden, del fragmento de la dirección (nunca llega al servidor; se borra del
 * historial); si no, se pinta con `BuscarAqui`: lo que ya se llenó en la misma página más la ubicación
 * compartida o buscada aquí. Así sirve abierta
 * directamente y sin pedir otra página, que sin señal no llegaría. NO guarda nada.
 */
export function PantallaDictar({
  pais,
  fragmentoPropio = "",
  enPagina = false,
  compartida,
  onEnviar,
}: {
  pais: string;
  /** Lo ya llenado en "Enviar mi ubicación" en esta misma página. */
  fragmentoPropio?: string;
  /** Dentro de otra pantalla: no ofrece enlaces que obliguen a salir de ella. */
  enPagina?: boolean;
  /** Lectura y "dónde estás" de la página que la contiene; sin ella usa los suyos. */
  compartida?: UbicacionConReferencia;
  /** Si viene, "enviar mi ubicación" se abre aquí mismo y la ubicación leída no se pierde. */
  onEnviar?: () => void;
}) {
  const propia = useUbicacionConReferencia();
  const ubicacion = compartida ?? propia;
  const fragmento = useFragmentoDelEnlace();
  const minuto = useSyncExternalStore(suscribirAlReloj, minutoActual, () => 0);
  const { datos: delEnlace, descartados }: DatosDelEnlace = leerDatosDelEnlace(fragmento);

  const mios = leerFragmento(fragmentoPropio);
  const elegidos = elegirDatos(delEnlace, mios, enPagina);
  if (elegidos?.delEnlace) {
    return (
      <div className="space-y-4">
        <p className="text-base">{AYUDA_A4}</p>
        <p className="text-base font-semibold">{AVISO_DATOS_DEL_ENLACE}</p>
        {descartados > 0 && <p className="text-base">{AVISO_DATOS_IGNORADOS}</p>}
        <Lineas d={elegidos.datos} minuto={minuto} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {descartados > 0 && <p className="text-base">{AVISO_DATOS_IGNORADOS}</p>}
      {/* Siempre montado con lo propio: cambiar de panel o escribir no pierde la ubicación ni el foco. */}
      <BuscarAqui minuto={minuto} base={mios} ubicacion={ubicacion} />
      {!enPagina && (
        <p className="text-base">
          <a
            className="inline-flex min-h-11 items-center underline underline-offset-2"
            href={rutaConPais(RUTAS_ATRAPADO.ubicacion, pais)}
            {...(onEnviar && { [ATRIBUTO_EN_PAGINA]: true })}
            onClick={
              onEnviar &&
              ((e) => {
                if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault();
                onEnviar();
              })
            }
          >
            {BOTON_ENVIAR_UBICACION}
          </a>
        </p>
      )}
    </div>
  );
}

/** Sin datos previos: se busca la ubicación o se escribe dónde se está, sin salir de la pantalla. */
function BuscarAqui({ minuto, base, ubicacion }: { minuto: number; base: DatosDictado; ubicacion: UbicacionConReferencia }) {
  const { estado, solicitar, referencia, setReferencia } = ubicacion;
  const lectura = estado.fase === "lista" && estado.resultado.ok ? { r: estado.resultado, leidoEn: estado.leidoEn } : null;
  const d: DatosDictado = {
    ...base,
    referencia: referencia.trim() || undefined,
    ...(lectura && {
      plusCode: codificarPlusCode(lectura.r.coordenadas.latitud, lectura.r.coordenadas.longitud),
      radioM: lectura.r.radioM,
      leidoEn: lectura.leidoEn,
    }),
  };

  return (
    <>
      {hayUbicacionOReferencia(d) ? (
        <>
          <p className="text-base">{AYUDA_A4}</p>
          <Lineas d={d} minuto={minuto} />
        </>
      ) : (
        <>
          <h2 className="text-2xl font-bold">{TITULO_SIN_DATOS_A4}</h2>
          <p className="text-xl">{TEXTO_SIN_DATOS_A4}</p>
        </>
      )}
      {!d.plusCode && (
        <Boton tamano="grande" anchoCompleto icono="ubicacion" cargando={estado.fase === "buscando"} onClick={solicitar}>
          {BOTON_BUSCAR_DE_NUEVO}
        </Boton>
      )}
      <p role="status" className="text-base">
        {estado.fase === "buscando" && TEXTO_BUSCANDO}
        {estado.fase === "lista" && !estado.resultado.ok && MOTIVO_SIN_UBICACION[estado.resultado.motivo]}
      </p>
      <div className="space-y-1">
        <label htmlFor="referencia-dictar" className="text-base font-semibold">
          {ETIQUETA_REFERENCIA}
        </label>
        <input
          id="referencia-dictar"
          className="min-h-[48px] w-full rounded-[12px] border-2 bg-transparent px-3 text-base"
          value={referencia}
          maxLength={60}
          onChange={(e) => setReferencia(e.target.value)}
        />
      </div>
    </>
  );
}
