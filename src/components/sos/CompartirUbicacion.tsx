"use client";

import { useState, useSyncExternalStore } from "react";
import { Aviso, Boton } from "@/components/ui";
import { VENTANA_POR_DEFECTO_MS, useUbicacion } from "@/lib/geoloc";
import { codificarPlusCode } from "@/lib/pluscode";
import { componerMensajeCompartir, enlaceSms, enlaceWhatsApp } from "./compartir";
import { MOTIVO_SIN_UBICACION, TEXTO_ENLACE_SALE_DE_PUENTE } from "./textos";

/**
 * Hasta este radio (m) la lectura sostiene los 10 dígitos del Plus Code (celda de ~14 m). Con más
 * incertidumbre, dictar 10 dígitos aparenta una precisión que el teléfono no tiene y puede mandar
 * a quien busca a la puerta equivocada: se baja a la celda que SÍ contiene la lectura y se dice.
 */
export const RADIO_MAXIMO_PARA_10_DIGITOS_M = 25;
/** Celda de 8 dígitos: ~275 m de lado. Solo contiene una lectura cuyo margen no la supera. */
export const RADIO_MAXIMO_PARA_8_DIGITOS_M = 275;
/** Celda de 6 dígitos: ~5,5 km de lado. Con más margen que esto no se da ningún código. */
export const RADIO_MAXIMO_PARA_6_DIGITOS_M = 5500;

export const TEXTO_CODIGO_APROXIMADO =
  "Este código es aproximado: cubre una zona de unos 275 metros. Quien lo reciba debe confirmar contigo dónde estás.";
export const TEXTO_CODIGO_MUY_APROXIMADO =
  "Este código es muy aproximado: cubre una zona de unos 5 kilómetros. Quien lo reciba debe confirmar contigo dónde estás.";
export const TEXTO_SIN_CODIGO_POR_IMPRECISION =
  "Tu ubicación es demasiado imprecisa para darte un código útil. Dile a quien avises dónde estás con palabras.";

/**
 * Plus Code a mostrar y compartir según la precisión real de la lectura, con su aviso si se recortó.
 * El recorte sigue el radio real: la celda elegida es la más fina que aún contiene la lectura.
 * `codigo` es null cuando ninguna celda razonable la contiene.
 */
export function plusCodeSegunPrecision(
  plusCode: string,
  radioM: number,
): { codigo: string | null; aviso: string | null } {
  if (radioM <= RADIO_MAXIMO_PARA_10_DIGITOS_M) return { codigo: plusCode, aviso: null };
  // Los primeros 8 dígitos + "+" siguen siendo un código completo y válido (sin los 2 finos).
  if (radioM <= RADIO_MAXIMO_PARA_8_DIGITOS_M) return { codigo: `${plusCode.slice(0, 8)}+`, aviso: TEXTO_CODIGO_APROXIMADO };
  // 6 dígitos se rellenan con "00" antes del "+": formato oficial de código acortado.
  if (radioM <= RADIO_MAXIMO_PARA_6_DIGITOS_M) {
    return { codigo: `${plusCode.slice(0, 6)}00+`, aviso: TEXTO_CODIGO_MUY_APROXIMADO };
  }
  return { codigo: null, aviso: TEXTO_SIN_CODIGO_POR_IMPRECISION };
}

const sinSuscripcion = () => () => {};
const hojaDeCompartirDisponible = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

/**
 * Nivel 0: la persona busca su ubicación y se la manda a alguien de confianza.
 * No hay ninguna petición al servidor: el código se calcula aquí y el mensaje lo envía el
 * sistema del teléfono cuando ella toca. Nada se guarda (ni en el navegador).
 *
 * El permiso de ubicación se pide solo al tocar "Buscar mi ubicación", nunca al abrir la página.
 * Antes de compartir se avisa que el mensaje sale de Puente (TEXTO_ENLACE_SALE_DE_PUENTE): lo que
 * pase después ya no lo controla Puente.
 * Compartir NO exige ubicación: sin ella el mensaje avisa que no se pudo obtener.
 */
export function CompartirUbicacion({ numeroEmergencia }: { numeroEmergencia: string }) {
  const { estado, solicitar } = useUbicacion();
  const puedeUsarHoja = useSyncExternalStore(sinSuscripcion, hojaDeCompartirDisponible, () => false);
  const [falloHoja, setFalloHoja] = useState(false);

  const ubicacion = estado.fase === "lista" && estado.resultado.ok ? estado.resultado : null;
  const plusCodeCompleto = ubicacion
    ? codificarPlusCode(ubicacion.coordenadas.latitud, ubicacion.coordenadas.longitud)
    : null;
  const { codigo: plusCode, aviso: avisoCodigo } =
    ubicacion && plusCodeCompleto
      ? plusCodeSegunPrecision(plusCodeCompleto, ubicacion.radioM)
      : { codigo: null as string | null, aviso: null as string | null };
  const mensaje = componerMensajeCompartir({ plusCode, radioM: ubicacion?.radioM ?? null, numeroEmergencia });

  async function compartirConHoja() {
    setFalloHoja(false);
    try {
      await navigator.share({ text: mensaje });
    } catch (e) {
      // Cerrar la hoja sin elegir lanza AbortError: no es un fallo.
      if (!(e instanceof DOMException && e.name === "AbortError")) setFalloHoja(true);
    }
  }

  return (
    <section aria-labelledby="titulo-compartir" className="space-y-4">
      <h2 id="titulo-compartir" className="text-xl font-bold">
        Avisar a alguien de confianza
      </h2>

      {estado.fase === "inactiva" && (
        <>
          <p className="text-base">
            Tu teléfono te pedirá permiso para usar tu ubicación. Solo se usa para armar el mensaje que tú envíes.
          </p>
          <Boton variante="secundario" tamano="grande" anchoCompleto icono="ubicacion" onClick={solicitar}>
            Buscar mi ubicación
          </Boton>
        </>
      )}

      {estado.fase === "buscando" && (
        <p role="status" className="text-base">
          Buscando tu ubicación. Puede tardar hasta {Math.round(VENTANA_POR_DEFECTO_MS / 1000)} segundos.
        </p>
      )}

      {estado.fase === "lista" && !estado.resultado.ok && (
        <Aviso variante="aviso">
          <p>{MOTIVO_SIN_UBICACION[estado.resultado.motivo]}</p>
          <p>Aun así puedes avisar a alguien: el mensaje le dirá que no se pudo obtener tu ubicación.</p>
        </Aviso>
      )}

      {ubicacion && !plusCode && avisoCodigo && (
        <div role="status" className="space-y-1 rounded-[16px] border-2 p-4">
          <p className="text-base">{avisoCodigo}</p>
        </div>
      )}

      {ubicacion && plusCode && (
        <div role="status" className="space-y-1 rounded-[16px] border-2 p-4">
          <p className="text-base">Tu código de ubicación (puedes dictarlo si llamas):</p>
          <p translate="no" className="font-mono text-3xl font-bold tracking-widest">
            {plusCode}
          </p>
          <p className="text-base">
            Precisión {ubicacion.nivel === "precisa" ? "buena" : "aproximada"}: unos {ubicacion.radioM} metros.
            {ubicacion.nivel === "aproximada" && !avisoCodigo && " Quien lo reciba debe confirmar contigo dónde estás."}
          </p>
          {avisoCodigo && <p className="text-base">{avisoCodigo}</p>}
        </div>
      )}

      <p className="text-base">{TEXTO_ENLACE_SALE_DE_PUENTE}</p>

      <div className="space-y-3">
        {puedeUsarHoja && (
          <Boton tamano="grande" anchoCompleto icono="mensaje" onClick={compartirConHoja}>
            Compartir con una persona de confianza
          </Boton>
        )}
        <Boton href={enlaceSms(mensaje)} variante="secundario" tamano="grande" anchoCompleto icono="mensaje">
          Enviar por mensaje de texto
        </Boton>
        <Boton
          href={enlaceWhatsApp(mensaje)}
          variante="secundario"
          tamano="grande"
          anchoCompleto
          icono="mensaje"
          target="_blank"
          rel="noopener noreferrer"
        >
          Enviar por WhatsApp
        </Boton>
        {falloHoja && <p role="alert" className="text-base">No se pudo abrir la hoja de compartir. Usa uno de los otros botones.</p>}
      </div>
    </section>
  );
}
