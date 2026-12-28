/** Textos de "Puente en tu celular": instalar y pantalla sin conexión. Sin promesas de rescate ni tiempos. */
export const RUTA_EN_TU_CELULAR = "/en-tu-celular";
/** Atajo del icono instalado: abre la pantalla de persona atrapada (solo llama, muestra y prepara mensajes). */
export const URL_ATAJO_ATRAPADO = "/sos/atrapado?origen=app";

export const TITULO_APP = "Puente en tu celular";
export const TITULO_INSTALAR = "Instalar la app";
export const BOTON_INSTALAR = "Instalar Puente en este celular";
export const PASOS_IOS: readonly string[] = [
  "Abre el menú «Compartir» del navegador (el cuadro con una flecha hacia arriba).",
  "Elige «Añadir a pantalla de inicio».",
  "Abre Puente desde el icono nuevo una vez, con internet, y elige ahí tu país.",
];
export const TEXTO_QUE_HACE_SIN_CONEXION =
  "Abre Puente al menos una vez con internet. Después, si una página no carga por falta de internet, debería salir una pantalla de emergencia para llamar, ver tu ubicación y preparar un mensaje. Pruébalo con el modo avión antes de necesitarlo. El resto de Puente sí necesita internet.";
export const ENLACE_AJUSTES = "Voz y pantalla sin conexión";

export const TITULO_PAIS = "Si no hay internet";
export const ETIQUETA_PAIS = "País para la pantalla sin conexión";
export const OPCION_SIN_PAIS = "No guardar ningún país";
export const TEXTO_PAIS = "Solo se guarda el código del país, en este teléfono. Sin país guardado, la pantalla sin conexión te pedirá elegirlo.";
export const TEXTO_PAIS_NO_GUARDADO = "Este teléfono no dejó guardar el país.";
export const textoPaisGuardado = (nombre: string) => `Guardado: ${nombre}.`;
