/**
 * Lo que el PROPIO teléfono ofrece por voz. Solo entra lo leído en documentación oficial de Apple o de
 * Google, con su enlace; lo que no se pudo confirmar no se escribe (sin frases exactas de Siri para
 * llamar: la que Apple publica usa el número de un país concreto). Puente no lo ha probado.
 */
export const TITULO_VOZ_TELEFONO = "Con la voz de tu teléfono";
export const CONSULTADO_EL = "2026-12-28";

export interface AyudaDeVoz {
  texto: string;
  fuente: { nombre: string; url: string };
}

export const AYUDAS_DE_VOZ: readonly AyudaDeVoz[] = [
  {
    texto: "iPhone: Apple indica que Siri sirve para pedir ayuda de emergencia sin usar las manos en sus equipos. Revisa hoy cómo está Siri en el tuyo; no hagas llamadas de prueba a emergencias.",
    fuente: { nombre: "Apple: funciones de seguridad (en inglés)", url: "https://support.apple.com/safety-features" },
  },
  {
    texto: "Android con Gemini: Google pide NO usar la app Teléfono en Gemini para llamar a emergencias. Usa directamente la app de llamadas del teléfono.",
    fuente: { nombre: "Ayuda de Gemini", url: "https://support.google.com/gemini/answer/15575143?hl=es-419" },
  },
  {
    texto: "Android con Acceso por voz activado e iniciado: el comando «Abrir» y el nombre de una app la abre. Prueba antes si funciona con Puente instalado.",
    fuente: { nombre: "Ayuda de Accesibilidad de Android", url: "https://support.google.com/accessibility/android/answer/6151854?hl=es-419" },
  },
];

export const NOTA_VOZ_TELEFONO =
  "Puente no ha probado estas funciones en tu teléfono. Y Puente no se activa solo con la pantalla apagada ni con la app cerrada.";
