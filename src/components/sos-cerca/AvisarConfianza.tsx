"use client";

import { Aviso, Boton } from "@/components/ui";
import { armarSmsAlguienAtrapado, type DatosSms } from "@/content/atrapado/plantillas-sms";
import { enlaceSms, enlaceWhatsApp, MOTIVO_SIN_UBICACION, TEXTO_ENLACE_SALE_DE_PUENTE } from "@/components/sos";
import { useUbicacion } from "@/lib/geoloc";
import { codificarPlusCode } from "@/lib/pluscode";

interface Props {
  /** Datos ya reunidos por la persona; la ubicación se suma aquí si `conUbicacion`. */
  datos: Omit<DatosSms, "plusCode" | "radioM">;
  /** El modo remoto NO la pide: la ubicación de quien llama de lejos no sirve de nada. */
  conUbicacion: boolean;
}

/**
 * Arma el mensaje "ALGUIEN ATRAPADO" y deja que la persona lo mande. Puente no envía nada: abre
 * la app de mensajes o de WhatsApp y ella pulsa. No existe estado "enviado" (Puente no puede saberlo).
 * El permiso de ubicación se pide solo al tocar el botón, nunca al abrir la página.
 */
export function AvisarConfianza({ datos, conUbicacion }: Props) {
  const { estado, solicitar } = useUbicacion();
  const lectura = estado.fase === "lista" && estado.resultado.ok ? estado.resultado : null;
  const plusCode = lectura ? codificarPlusCode(lectura.coordenadas.latitud, lectura.coordenadas.longitud) : undefined;
  const mensaje = armarSmsAlguienAtrapado({ ...datos, ...(plusCode ? { plusCode, radioM: lectura?.radioM } : {}) });

  return (
    <div className="space-y-4">
      {conUbicacion && estado.fase === "inactiva" && (
        <Boton type="button" variante="secundario" tamano="grande" anchoCompleto icono="ubicacion" onClick={solicitar}>
          Buscar mi ubicación
        </Boton>
      )}
      {conUbicacion && estado.fase === "buscando" && <p role="status" className="text-base">Buscando tu ubicación…</p>}
      {conUbicacion && estado.fase === "lista" && !estado.resultado.ok && (
        <Aviso variante="aviso">
          <p>{MOTIVO_SIN_UBICACION[estado.resultado.motivo]}</p>
          <p>El mensaje usará el punto de referencia que escribiste.</p>
        </Aviso>
      )}
      {lectura && plusCode && (
        <div role="status" className="space-y-1 rounded-[16px] border-2 p-4">
          <p className="text-base">Código de ubicación de este teléfono:</p>
          <p translate="no" className="font-mono text-2xl font-bold tracking-widest">
            {plusCode}
          </p>
          <p className="text-base">
            Precisión {lectura.nivel === "precisa" ? "buena" : "aproximada"}: unos {lectura.radioM} metros. Confirma que
            es el lugar de la persona atrapada y no el tuyo.
          </p>
        </div>
      )}

      <div className="space-y-1 rounded-[16px] border-2 p-4">
        <p className="text-base font-semibold">Así quedará el mensaje:</p>
        <p translate="no" className="text-base">
          {mensaje}
        </p>
      </div>

      <div className="space-y-3">
        <Boton href={enlaceSms(mensaje)} variante="secundario" tamano="grande" anchoCompleto icono="mensaje">
          Abrir en mensajes de texto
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
          Abrir en WhatsApp
        </Boton>
      </div>
      <p className="text-base">Se abrirá tu app y tú pulsas enviar. Puente no envía nada por ti.</p>
      <p className="text-base">{TEXTO_ENLACE_SALE_DE_PUENTE}</p>
    </div>
  );
}
