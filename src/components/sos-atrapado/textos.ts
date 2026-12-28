/**
 * Textos fijos del modo "Estoy atrapado/a" (T10.10). UNA fuente de verdad para las pantallas y para
 * los tests de Do No Harm, igual que `components/sos/textos.ts`.
 *
 * Lo que NO está aquí a propósito:
 *  - los consejos de seguridad (viven en `src/content/guias`, con su fuente, estado y firma);
 *  - las plantillas del mensaje de texto (viven en `src/content/atrapado/plantillas-sms.ts`);
 *  - cualquier número de emergencia (sale del registro `src/content/emergencia`).
 *
 * Reglas que vigilan los tests (informe 13, juez 14):
 *  - nada promete rescate, tiempos ni "ayuda en camino"; nunca se dice que algo "fue enviado" o
 *    "recibido": Puente no puede saberlo;
 *  - sin jerga, sin patrocinio ni donaciones;
 *  - se dice sin rodeos que Puente no atiende avisos desde aquí y que la página no está guardada
 *    para abrirla sin señal (el service worker solo trae una pantalla de emergencia de respaldo).
 */
import { ESCENARIOS, CHIPS_HERIDOS, CHIPS_PELIGROS, CHIPS_PERSONAS, OPCIONES_VEHICULO, PREGUNTA_VEHICULO, TEXTO_SIN_GUIA_OFICIAL, TEXTO_SOLO_LLAMAR } from "@/content/atrapado/chips";
import { AVISO_ABRIR_MENSAJES, ESTADOS_SMS } from "@/content/atrapado/plantillas-sms";
import { ENCABEZADO_TARJETA, PIE_TARJETA, ROTULO_TARJETA } from "@/content/atrapado/tarjeta-5-lineas";
import { AVISO_PENDIENTE_REVISION } from "@/content/guias/tipos";
import {
  TEXTO_NADA_SE_GUARDA,
  TEXTO_NO_REEMPLAZA,
  TEXTO_SIN_AVISOS,
  TEXTO_SIN_RESPUESTA_ASEGURADA,
} from "@/components/sos/textos";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";

/** Rutas del modo atrapado. Una sola lista: los enlaces y los tests salen de aquí. */
export const RUTAS_ATRAPADO = {
  inicio: "/sos/atrapado",
  ubicacion: "/sos/atrapado/ubicacion",
  dictar: "/sos/atrapado/dictar",
  /** A3 (T10.11). Hasta que exista y su bandera esté encendida, ningún enlace apunta aquí. */
  senal: "/sos/atrapado/senal",
  /** B (T10.12): "hay alguien atrapado cerca". */
  cerca: "/sos/cerca",
} as const;

// ── Entradas desde /sos ─────────────────────────────────────────────────────────────────

export const TITULO_ENTRADAS = "Si estás atrapado/a, o hay alguien atrapado";
export const ENTRADA_ATRAPADO = {
  texto: "Estoy atrapado/a o encerrado/a",
  ayuda: "Qué hacer ahora y un mensaje con tu ubicación.",
} as const;
export const ENTRADA_CERCA = {
  texto: "Hay alguien atrapado cerca",
  ayuda: "Qué hacer, y qué no, para no ponerte en peligro.",
} as const;

// ── A1: /sos/atrapado ───────────────────────────────────────────────────────────────────

export const TITULO_A1 = "Mantén la calma. Respira despacio.";
export const AYUDA_LLAMAR = "Si la llamada no entra, prueba con un mensaje de texto.";
export const BOTON_ENVIAR_UBICACION = "Enviar mi ubicación por mensaje";
export const BOTON_DICTAR = "Mostrar mi ubicación en letra grande";
export const BOTON_SENAL = "Ayudar a que me encuentren";

export const TITULO_HAZ_ESTO = "Haz esto ahora";
export const TITULO_DONDE_ESTAS = "¿Dónde estás?";
export const AYUDA_DONDE_ESTAS = "Toca una opción para ver qué hacer en tu caso.";
export const BOTON_VOLVER_A_OPCIONES = "Volver a todas las opciones";
export const TEXTO_SIN_CONSEJOS_EXTRA =
  "Todavía no tenemos consejos específicos revisados para este caso. Sigue lo de «Haz esto ahora» y llama a la línea de emergencias.";
/** Frase ya usada en los textos de este modo; aquí va sola cuando la tarjeta no aplica. */
export const TEXTO_LLAMAR_Y_DECIR_DONDE = "Llama al {NUMERO_EMERGENCIA} y di dónde estás.";
export const BOTON_CERRAR_PANEL = "Cerrar esta parte";

export const TITULO_AVISO_HONESTO = "Antes de seguir";
/** Puente no atiende nada desde aquí: se dice completo, sin suavizar. */
export const TEXTOS_AVISO_HONESTO: readonly string[] = [
  TEXTO_NO_REEMPLAZA,
  TEXTO_SIN_RESPUESTA_ASEGURADA,
  TEXTO_SIN_AVISOS,
  TEXTO_NO_REGISTRADA,
];
/** El motivo de fondo: la página es apoyo. Sin promesas de funcionar sin señal. */
export const TEXTO_APOYO_NO_PRINCIPAL =
  "Esta página es un apoyo, no tu herramienta principal. Bajo escombros puede faltar señal o batería.";
export const TEXTO_SIN_RED =
  "Esta página todavía no se guarda en tu teléfono para abrirla sin señal. Si ya la tienes abierta, quédate en ella: abrir otra página necesita conexión. " +
  "Cuando termina de cargar, la ubicación y la letra grande se abren aquí mismo, sin pedir otra página.";

/** Mientras no hay guía revisada para el lugar: no se rellena con consejos de otra fuente. */
export const TEXTO_SIN_GUIA_PARA_ESTE_LUGAR =
  "Para este lugar no tenemos una guía revisada. Llama al {NUMERO_EMERGENCIA} y di dónde estás.";

// ── A2: /sos/atrapado/ubicacion ─────────────────────────────────────────────────────────

export const TITULO_A2 = "Enviar mi ubicación por mensaje";
export const TEXTO_PERMISO_UBICACION =
  "Tu teléfono te pedirá permiso para usar tu ubicación. Solo se usa para armar el mensaje que tú envíes; Puente no la recibe.";
export const BOTON_BUSCAR_UBICACION = "Buscar mi ubicación";
export const TEXTO_BUSCANDO = "Buscando tu ubicación. Puede tardar hasta 20 segundos.";
export const TEXTO_SIN_UBICACION_IGUAL_AVISA =
  "Aun así puedes avisar: escribe abajo dónde estás y el mensaje dirá que no hay ubicación del teléfono.";
export const TITULO_CODIGO = "Tu código de ubicación";
export const TEXTO_CODIGO_DICTAR = "Puedes dictarlo si llamas.";
export const TEXTO_APROXIMADA = "Quien lo reciba debe confirmar contigo dónde estás.";

export const ETIQUETA_REFERENCIA = "Dónde estás (barrio, calle, algo que se vea cerca)";
export const AYUDA_REFERENCIA = "Escribe también el municipio. Sin ubicación del teléfono, esto es lo único que dirá el mensaje.";
export const ETIQUETA_TELEFONO = "Tu número de teléfono (si quieres que te llamen)";
export const TITULO_DATOS_OPCIONALES = "Si puedes, cuéntanos más (opcional)";
export const ETIQUETA_PERSONAS = "¿Cuántas personas hay?";
export const ETIQUETA_HERIDOS = "¿Hay heridos?";
export const ETIQUETA_PELIGROS = "¿Hay peligros cerca?";
export const AYUDA_PELIGROS =
  "Los peligros no caben en el mensaje de texto: salen en la pantalla de letra grande, para quien te atienda por teléfono.";

export const TITULO_MENSAJE = "Tu mensaje";
export const AYUDA_MENSAJE = "Esto es lo único que dirá tu mensaje. Si falta algo, añádelo arriba."; 
export const BOTON_ABRIR_MENSAJES = "Abrir mi app de mensajes";
export const BOTON_COPIAR = "Copiar el texto";
export const BOTON_COMPARTIR = "Compartir con una persona de confianza";
export const TEXTO_COPIADO = "Texto copiado. Pégalo en un mensaje.";
export const TEXTO_NO_SE_PUDO_COPIAR = "No se pudo copiar. Selecciona el texto y cópialo a mano.";
export const TEXTO_NO_SE_PUDO_COMPARTIR = "No se pudo abrir la hoja de compartir. Usa uno de los otros botones.";
export const ETIQUETA_ESTADO_MENSAJE = "Estado del mensaje";

// ── A4: /sos/atrapado/dictar ────────────────────────────────────────────────────────────

export const TITULO_A4 = "Para dictar a quien te atienda";
export const AYUDA_A4 = "Lee estas líneas en voz alta, una por una.";
export const TITULO_SIN_DATOS_A4 = "No hay una ubicación para mostrar";
export const TEXTO_SIN_DATOS_A4 =
  "Puente no guarda nada: la ubicación solo está en la pantalla donde la buscaste. Búscala de nuevo, o di dónde estás con tus palabras.";
export const BOTON_BUSCAR_DE_NUEVO = "Buscar mi ubicación";
export const ETIQUETA_DONDE_ESTOY = "Dónde estoy";
export const ETIQUETA_CODIGO_A4 = "Código de ubicación";
export const ETIQUETA_COMO_SE_DICE = "Así se dice";
export const ETIQUETA_PRECISION_A4 = "Qué tan exacta es";
export const ETIQUETA_PERSONAS_A4 = "Personas";
export const ETIQUETA_HERIDOS_A4 = "Heridos";
export const ETIQUETA_PELIGROS_A4 = "Peligros";
export const ETIQUETA_TELEFONO_A4 = "Mi teléfono";
export const TEXTO_DELETREO_NO_OFICIAL =
  "Las palabras para deletrear son una ayuda de Puente; la línea de emergencias puede usar otras.";

// ── Barrido de textos ───────────────────────────────────────────────────────────────────

/**
 * Todo el copy fijo del modo atrapado en una lista (incluido lo que viene de `src/content`):
 * lo recorren los tests de jerga, de promesas y de la palabra "Enviado". Quien añada un texto
 * visible nuevo lo añade aquí; un test comprueba que cada constante exportada esté incluida.
 */
export const TODOS_LOS_TEXTOS_ATRAPADO: readonly string[] = [
  TITULO_ENTRADAS,
  ENTRADA_ATRAPADO.texto,
  ENTRADA_ATRAPADO.ayuda,
  ENTRADA_CERCA.texto,
  ENTRADA_CERCA.ayuda,
  TITULO_A1,
  AYUDA_LLAMAR,
  BOTON_ENVIAR_UBICACION,
  BOTON_DICTAR,
  BOTON_SENAL,
  TITULO_HAZ_ESTO,
  TITULO_DONDE_ESTAS,
  AYUDA_DONDE_ESTAS,
  BOTON_VOLVER_A_OPCIONES,
  TEXTO_SIN_CONSEJOS_EXTRA,
  TEXTO_LLAMAR_Y_DECIR_DONDE,
  BOTON_CERRAR_PANEL,
  TITULO_AVISO_HONESTO,
  ...TEXTOS_AVISO_HONESTO,
  TEXTO_APOYO_NO_PRINCIPAL,
  TEXTO_SIN_RED,
  TEXTO_SIN_GUIA_PARA_ESTE_LUGAR,
  TEXTO_NADA_SE_GUARDA,
  TITULO_A2,
  TEXTO_PERMISO_UBICACION,
  BOTON_BUSCAR_UBICACION,
  TEXTO_BUSCANDO,
  TEXTO_SIN_UBICACION_IGUAL_AVISA,
  TITULO_CODIGO,
  TEXTO_CODIGO_DICTAR,
  TEXTO_APROXIMADA,
  ETIQUETA_REFERENCIA,
  AYUDA_REFERENCIA,
  ETIQUETA_TELEFONO,
  TITULO_DATOS_OPCIONALES,
  ETIQUETA_PERSONAS,
  ETIQUETA_HERIDOS,
  ETIQUETA_PELIGROS,
  AYUDA_PELIGROS,
  TITULO_MENSAJE,
  AYUDA_MENSAJE,
  BOTON_ABRIR_MENSAJES,
  BOTON_COPIAR,
  BOTON_COMPARTIR,
  TEXTO_COPIADO,
  TEXTO_NO_SE_PUDO_COPIAR,
  TEXTO_NO_SE_PUDO_COMPARTIR,
  ETIQUETA_ESTADO_MENSAJE,
  TITULO_A4,
  AYUDA_A4,
  TITULO_SIN_DATOS_A4,
  TEXTO_SIN_DATOS_A4,
  BOTON_BUSCAR_DE_NUEVO,
  ETIQUETA_DONDE_ESTOY,
  ETIQUETA_CODIGO_A4,
  ETIQUETA_COMO_SE_DICE,
  ETIQUETA_PRECISION_A4,
  ETIQUETA_PERSONAS_A4,
  ETIQUETA_HERIDOS_A4,
  ETIQUETA_PELIGROS_A4,
  ETIQUETA_TELEFONO_A4,
  TEXTO_DELETREO_NO_OFICIAL,
  // De src/content: lo que estas pantallas muestran tal cual.
  ENCABEZADO_TARJETA,
  PIE_TARJETA,
  ROTULO_TARJETA,
  AVISO_PENDIENTE_REVISION,
  AVISO_ABRIR_MENSAJES,
  ...ESTADOS_SMS,
  PREGUNTA_VEHICULO,
  TEXTO_SOLO_LLAMAR,
  TEXTO_SIN_GUIA_OFICIAL,
  ...ESCENARIOS.map((e) => e.etiqueta),
  ...OPCIONES_VEHICULO.map((e) => e.etiqueta),
  ...CHIPS_PERSONAS.map((e) => e.etiqueta),
  ...CHIPS_HERIDOS.map((e) => e.etiqueta),
  ...CHIPS_PELIGROS.map((e) => e.etiqueta),
];
