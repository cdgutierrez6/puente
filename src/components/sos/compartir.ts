/**
 * Mensaje y enlaces para compartir la ubicación con una persona de confianza.
 *
 * Funciones puras: el envío lo hace el sistema (hoja de compartir, SMS o WhatsApp) cuando la
 * persona toca; Puente no envía nada ni guarda el mensaje. El mensaje lleva el Plus Code, no
 * coordenadas sueltas: se puede dictar por teléfono y pegar en cualquier mapa.
 */

export interface DatosParaCompartir {
  /** Código de la ubicación, o null si no se obtuvo. */
  readonly plusCode: string | null;
  /** Radio de precisión en metros (ya redondeado hacia arriba), o null. */
  readonly radioM: number | null;
  /** Número al que la persona de confianza puede llamar por ti. */
  readonly numeroEmergencia: string;
}

export function componerMensajeCompartir({ plusCode, radioM, numeroEmergencia }: DatosParaCompartir): string {
  const apertura = `Estoy en una emergencia. Llámame, o llama al ${numeroEmergencia} por mí.`;
  if (!plusCode) {
    return `${apertura} No pude obtener mi ubicación.`;
  }
  const margen = radioM !== null ? `, con un margen de unos ${radioM} metros` : "";
  return `${apertura} Mi ubicación (Plus Code): ${plusCode}${margen}. Pega el código en la búsqueda de un mapa para verla.`;
}

/** `?&body=` funciona en Android y en iOS: iOS ignora el `?` vacío y lee el `&`. */
export function enlaceSms(mensaje: string): string {
  return `sms:?&body=${encodeURIComponent(mensaje)}`;
}

export function enlaceWhatsApp(mensaje: string): string {
  return `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
}

/** País del evento desde el parámetro `?pais=`. Solo acepta dos letras; cualquier otra cosa es Colombia. */
export function paisDesdeParametro(valor: string | string[] | undefined): string {
  const bruto = Array.isArray(valor) ? valor[0] : valor;
  return bruto && /^[A-Za-z]{2}$/.test(bruto) ? bruto.toUpperCase() : "CO";
}
