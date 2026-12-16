import type { RegistroCanales } from "@/core/relay/contract";
import { crearServicioRelay } from "@/core/relay/servicio";
import { relayWhatsappHabilitado } from "@/lib/env";
import { modoActual } from "@/lib/modo";
import { canalRelayWeb } from "./canal-web";
import { canalRelayWhatsapp } from "./canal-whatsapp";

/**
 * Cableado de infraestructura del relay: selecciona los canales según la config y expone el
 * servicio ya conectado. WEB siempre disponible; WhatsApp sólo si el flag está encendido (y aun
 * así hoy es un stub). El hard-block de SIMULACRO lo aplica el servicio (core) antes de invocar
 * cualquier canal externo — aquí sólo se decide qué adaptadores existen.
 */
export function registroCanales(): RegistroCanales {
  const canales: RegistroCanales = { WEB: canalRelayWeb };
  if (relayWhatsappHabilitado()) canales.WHATSAPP = canalRelayWhatsapp;
  return canales;
}

/** Servicio de relay listo para las superficies (rutas/acciones), con los canales configurados. */
export const servicioRelay = crearServicioRelay({ canales: registroCanales(), modo: modoActual });
