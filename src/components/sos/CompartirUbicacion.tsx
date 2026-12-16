"use client";

import { useState, useSyncExternalStore } from "react";
import { Aviso, Boton } from "@/components/ui";
import { VENTANA_POR_DEFECTO_MS, useUbicacion } from "@/lib/geoloc";
import { codificarPlusCode } from "@/lib/pluscode";
import { componerMensajeCompartir, enlaceSms, enlaceWhatsApp } from "./compartir";
import { MOTIVO_SIN_UBICACION } from "./textos";

const sinSuscripcion = () => () => {};
const hojaDeCompartirDisponible = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

/**
 * Nivel 0: la persona busca su ubicación y se la manda a alguien de confianza.
 * No hay ninguna petición al servidor: el código se calcula aquí y el mensaje lo envía el
 * sistema del teléfono cuando ella toca. Nada se guarda (ni en el navegador).
 *
 * El permiso de ubicación se pide solo al tocar "Buscar mi ubicación", nunca al abrir la página.
 * Compartir NO exige ubicación: sin ella el mensaje avisa que no se pudo obtener.
 */
export function CompartirUbicacion({ numeroEmergencia }: { numeroEmergencia: string }) {
  const { estado, solicitar } = useUbicacion();
  const puedeUsarHoja = useSyncExternalStore(sinSuscripcion, hojaDeCompartirDisponible, () => false);
  const [falloHoja, setFalloHoja] = useState(false);

  const ubicacion = estado.fase === "lista" && estado.resultado.ok ? estado.resultado : null;
  const plusCode = ubicacion ? codificarPlusCode(ubicacion.coordenadas.latitud, ubicacion.coordenadas.longitud) : null;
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

      {ubicacion && plusCode && (
        <div role="status" className="space-y-1 rounded-[16px] border-2 p-4">
          <p className="text-base">Tu código de ubicación (puedes dictarlo si llamas):</p>
          <p translate="no" className="font-mono text-3xl font-bold tracking-widest">
            {plusCode}
          </p>
          <p className="text-base">
            Precisión {ubicacion.nivel === "precisa" ? "buena" : "aproximada"}: unos {ubicacion.radioM} metros.
            {ubicacion.nivel === "aproximada" && " Quien lo reciba debe confirmar contigo dónde estás."}
          </p>
        </div>
      )}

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
