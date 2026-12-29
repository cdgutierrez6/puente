import { MAX_TEXTO, MIN_TEXTO } from "./constantes";

/**
 * Validación del formulario y traducción de las respuestas de error de POST /api/solicitudes a
 * mensajes por campo. Lógica pura (sin React) para probarla a fondo.
 */

/** Campos con control propio en pantalla. El id coincide con el `id` del input. */
export type CampoForm = "texto" | "municipio" | "consentimiento" | "nombre" | "telefono" | "ubicacion";
export type ErroresCampo = Partial<Record<CampoForm, string>>;

/** Orden visual de arriba abajo: el primer error de esta lista recibe el foco. */
export const ORDEN_CAMPOS: readonly CampoForm[] = [
  "texto",
  "municipio",
  "nombre",
  "telefono",
  "ubicacion",
  "consentimiento",
];

export const MENSAJES = {
  textoVacio: "Cuéntanos qué necesitas, aunque sea en una frase.",
  textoCorto: `Escribe al menos ${MIN_TEXTO} caracteres.`,
  textoLargo: `El mensaje es muy largo: máximo ${MAX_TEXTO} caracteres.`,
  municipio: "Elige tu municipio de la lista.",
  consentimiento: "Marca la casilla para poder enviar tu solicitud.",
} as const;

export interface ValoresForm {
  texto: string;
  /** Código DANE del municipio ELEGIDO de la lista, o null si lo escrito no coincide con ninguno. */
  codMpio: string | null;
  autoReporte: boolean;
  consentimiento: boolean;
}

export function validarFormulario(v: ValoresForm): ErroresCampo {
  const errores: ErroresCampo = {};
  const texto = v.texto.trim();
  if (texto.length === 0) errores.texto = MENSAJES.textoVacio;
  else if (texto.length < MIN_TEXTO) errores.texto = MENSAJES.textoCorto;
  else if (v.texto.length > MAX_TEXTO) errores.texto = MENSAJES.textoLargo;

  if (!v.codMpio) errores.municipio = MENSAJES.municipio;
  if (v.autoReporte && !v.consentimiento) errores.consentimiento = MENSAJES.consentimiento;
  return errores;
}

/**
 * Errores sin el del campo que la persona acaba de editar. Un mensaje de "falta el municipio"
 * que sigue ahí después de elegirlo es falso y, con lector de pantalla, sigue anunciándose; se
 * limpia al corregir. No re-valida: lo vuelve a comprobar el siguiente envío. Devuelve el MISMO
 * objeto si no había error en ese campo, para que setState no provoque un render de más.
 */
export function sinErrorDe(errores: ErroresCampo, campo: CampoForm): ErroresCampo {
  if (errores[campo] === undefined) return errores;
  const resto = { ...errores };
  delete resto[campo];
  return resto;
}

export function primerCampoConError(errores: ErroresCampo): CampoForm | null {
  return ORDEN_CAMPOS.find((c) => errores[c] !== undefined) ?? null;
}

/** Campo del servidor ("contacto.telefono") -> control del formulario; null si no tiene uno propio. */
const CAMPO_SERVIDOR: Record<string, CampoForm> = {
  texto: "texto",
  codMpio: "municipio",
  consentimiento: "consentimiento",
  "contacto.nombre": "nombre",
  "contacto.telefono": "telefono",
  latExacta: "ubicacion",
  lngExacta: "ubicacion",
};

export interface ErrorEnvio {
  /** Mensaje para el aviso general (role=alert). Nunca vacío. */
  general: string;
  /** Mensajes por campo, para mostrar junto al control. */
  campos: ErroresCampo;
  /** true = la solicitud NO se envió por algo ajeno a lo escrito (red, servidor, límite): ofrecer Reintentar. */
  reintentable: boolean;
  /** true = la clave de idempotencia ya no sirve (el servidor la ligó a otro contenido): generar otra. */
  renovarClave: boolean;
}

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function extraerCampos(cuerpo: unknown): ErroresCampo {
  const campos: ErroresCampo = {};
  const lista = esObjeto(cuerpo) && Array.isArray(cuerpo.errores) ? cuerpo.errores : [];
  for (const item of lista) {
    if (!esObjeto(item) || typeof item.campo !== "string" || typeof item.mensaje !== "string") continue;
    const campo = CAMPO_SERVIDOR[item.campo];
    // Solo el primer mensaje por control: dos frases bajo el mismo campo abruman.
    if (campo && campos[campo] === undefined) campos[campo] = item.mensaje;
  }
  return campos;
}

function mensajeDelServidor(cuerpo: unknown): string | null {
  return esObjeto(cuerpo) && typeof cuerpo.error === "string" && cuerpo.error.trim() !== "" ? cuerpo.error : null;
}

/** Texto fijo cuando el envío falla por causas ajenas a lo escrito. Es el que pide el diseño. */
export const MENSAJE_NO_SE_ENVIO = "No se envió. No perdiste lo escrito.";

/**
 * Código estable que devuelve POST /api/solicitudes (403) en modo demo. Duplicado a propósito de
 * core/intake/demo.ts: este módulo es de cliente y no debe arrastrar la lógica de intake; el test
 * "coincide con el del servidor" en validacion.test.ts rompe el build si divergen.
 */
export const CODIGO_SOLICITUD_NO_DISPONIBLE_EN_DEMO = "SOLICITUD_NO_DISPONIBLE_EN_DEMO";

/** Aviso de respaldo si el cuerpo del 403 viniera sin mensaje legible. Sin número: la demo no sabe el país. */
export const MENSAJE_DEMO_NO_REGISTRA =
  "Aquí no se están recibiendo solicitudes ficticias: no se guarda nada y nadie va a atender esta solicitud. Si es una emergencia real, llama al número local de emergencias.";

export function errorDeRed(): ErrorEnvio {
  return { general: MENSAJE_NO_SE_ENVIO, campos: {}, reintentable: true, renovarClave: false };
}

/**
 * Traduce una respuesta HTTP no exitosa. El mensaje del servidor solo se muestra en los casos en
 * que está escrito para personas (400/422: validación y demo); en el resto se usa texto propio,
 * para no enseñar a la víctima un "Error interno" ni detalles técnicos.
 */
export function interpretarError(status: number, cuerpo: unknown): ErrorEnvio {
  const campos = extraerCampos(cuerpo);
  const delServidor = mensajeDelServidor(cuerpo);

  if (status === 400 || status === 422) {
    return {
      general: delServidor ?? "Revisa lo que escribiste y vuelve a enviar.",
      // Si el servidor rechazó algo sin control propio (p. ej. la dirección), el aviso general lo dice.
      campos,
      reintentable: false,
      renovarClave: false,
    };
  }
  // Demo: no es un fallo ni se puede reintentar; es el aviso de que aquí no se crea nada.
  if (status === 403 && esObjeto(cuerpo) && cuerpo.codigo === CODIGO_SOLICITUD_NO_DISPONIBLE_EN_DEMO) {
    return { general: delServidor ?? MENSAJE_DEMO_NO_REGISTRA, campos, reintentable: false, renovarClave: false };
  }
  if (status === 409) {
    return {
      general: "Este envío cambió desde el intento anterior. Revisa y vuelve a enviar.",
      campos,
      reintentable: false,
      renovarClave: true,
    };
  }
  if (status === 429) {
    return {
      general: "Hay muchas solicitudes en este momento. Espera un minuto y reintenta. Lo escrito sigue aquí.",
      campos,
      reintentable: true,
      renovarClave: false,
    };
  }
  // 5xx (incluye 503 "sin incidente activo") y cualquier otro: no es culpa de lo escrito.
  return { general: MENSAJE_NO_SE_ENVIO, campos, reintentable: true, renovarClave: false };
}
