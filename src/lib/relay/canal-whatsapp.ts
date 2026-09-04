import type { CanalRelay } from "@/core/relay/contract";

/**
 * Canal WhatsApp del relay — STUB (el SEAM para invertir). esExterno=true: alcanzaría el número real
 * de la víctima (que la org NUNCA ve). El adaptador real (Meta Cloud API/BSP o Twilio) + el webhook
 * entrante (HMAC sobre el raw body, ventana de tiempo, dedupe por externalId) se implementan en F7,
 * tras encender RELAY_WHATSAPP_ENABLED y con el DPA de transferencia internacional firmado (Ley 1581,
 * ver docs/DEUDA.md). Con el flag apagado NUNCA se registra este canal; si se invocara, falla ruidoso.
 */
export const canalRelayWhatsapp: CanalRelay = {
  canal: "WHATSAPP",
  esExterno: true,
  async entregar() {
    throw new Error("Canal WhatsApp del relay no implementado (stub tras RELAY_WHATSAPP_ENABLED).");
  },
};
