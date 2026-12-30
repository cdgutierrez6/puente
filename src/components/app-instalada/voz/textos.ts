/** Textos del modo voz. Nunca dicen que se llamó, se avisó o se envió: el modo voz solo abre pantallas. */
export const TITULO_VOZ = "Modo voz (opcional)";
export const AVISOS_VOZ: readonly string[] = [
  "Usa el reconocimiento de voz de tu navegador: lo que digas puede enviarse al proveedor del teléfono o del navegador.",
  "Necesita internet.",
  "Si la dejas activada y ya diste permiso, al abrir la app instalada escucha una frase sin que toques nada.",
  "Solo escucha con Puente abierto y a la vista. Puente no se activa solo con la pantalla apagada ni con la app cerrada.",
  "Puede no funcionar en iPhone con la app instalada, ni en todos los navegadores. Pruébalo antes.",
  "No llama por ti ni avisa a nadie: abre la pantalla y tú tocas el botón.",
];
export const COMANDOS_VOZ = "Puedes decir: «atrapado», «ayuda», «llamar» o «dónde estoy».";
export const BOTON_ACTIVAR_VOZ = "Activar modo voz";
export const BOTON_DESACTIVAR_VOZ = "Desactivar modo voz";
export const BOTON_HABLAR = "Hablar";
export const BOTON_DETENER = "Dejar de escuchar";
export const BOTON_CERRAR_VOZ = "Cerrar";
export const TEXTO_ESCUCHANDO = "Escuchando…";
export const TEXTO_VOZ_LISTA = "Modo voz activado. Toca «Hablar».";
export const TEXTO_SIN_SOPORTE = "Este navegador no permite usar la voz.";

export const FALLOS_VOZ = {
  permiso: "No hay permiso para usar el micrófono. El modo voz quedó desactivado; puedes permitirlo en los ajustes del navegador.",
  red: "La voz necesita internet. Toca los botones de la pantalla.",
  silencio: "No te oí. Toca «Hablar» para intentar otra vez.",
  "no-entendido": "No entendí. " + COMANDOS_VOZ,
  otro: "La voz no funcionó. Toca los botones de la pantalla.",
} as const;
export type FalloVoz = keyof typeof FALLOS_VOZ;
