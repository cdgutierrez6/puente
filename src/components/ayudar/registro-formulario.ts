/**
 * Lógica PURA del registro de organizaciones en 3 pasos (sin React, sin red): qué datos hay,
 * qué paso es válido y cómo se traduce cada respuesta del servidor a algo que la persona pueda
 * corregir. Vive aparte del componente para poder probarla sin navegador y para que la regla de
 * negocio ("qué exige cada paso") tenga un solo lugar.
 *
 * Los límites espejan `registroOrgSchema` (src/core/organizaciones/schema.ts), que sigue siendo la
 * autoridad: aquí solo se adelanta el aviso. Un test compara ambos para que no se desfasen.
 */

export const CATEGORIAS: readonly { valor: string; etiqueta: string }[] = [
  { valor: "RESCATE_BUSQUEDA", etiqueta: "Rescate y búsqueda" },
  { valor: "MEDICO", etiqueta: "Médico" },
  { valor: "AGUA_POTABLE", etiqueta: "Agua potable" },
  { valor: "ALIMENTOS", etiqueta: "Alimentos" },
  { valor: "REFUGIO", etiqueta: "Refugio" },
  { valor: "HIGIENE", etiqueta: "Higiene" },
  { valor: "COMUNICACION", etiqueta: "Comunicación" },
  { valor: "OTROS", etiqueta: "Otros" },
];

export const LIMITES = {
  nombreMin: 3,
  contactoMin: 2,
  passwordMin: 8,
  passwordMax: 200,
  descripcionMin: 10,
  descripcionMax: 2000,
} as const;

export type PasoRegistro = 1 | 2 | 3;
export const TOTAL_PASOS = 3;

export const TITULOS_PASO: Record<PasoRegistro, string> = {
  1: "Organización",
  2: "Cobertura",
  3: "Acuerdo de datos",
};

export interface Zona {
  cod: string;
  label: string;
}

export interface DatosRegistro {
  nombre: string;
  contactoNombre: string;
  email: string;
  password: string;
  descripcion: string;
  categorias: string[];
  zonas: Zona[];
  acuerdo: boolean;
}

export const DATOS_INICIALES: DatosRegistro = {
  nombre: "",
  contactoNombre: "",
  email: "",
  password: "",
  descripcion: "",
  categorias: [],
  zonas: [],
  acuerdo: false,
};

/** Campo del formulario -> mensaje. Un campo ausente es un campo válido. */
export type Errores = Partial<Record<keyof DatosRegistro, string>>;

/** A qué paso pertenece cada campo: permite llevar a la persona al paso que debe corregir. */
export const PASO_DE_CAMPO: Record<keyof DatosRegistro, PasoRegistro> = {
  nombre: 1,
  contactoNombre: 1,
  email: 1,
  password: 1,
  descripcion: 1,
  categorias: 2,
  zonas: 2,
  acuerdo: 3,
};

// Deliberadamente laxo: la validación real es la del servidor; esto solo atrapa el olvido de "@".
const EMAIL_PLAUSIBLE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarPaso(paso: PasoRegistro, d: DatosRegistro): Errores {
  const e: Errores = {};
  if (paso === 1) {
    if (d.nombre.trim().length < LIMITES.nombreMin) e.nombre = "El nombre de la organización es muy corto.";
    if (d.contactoNombre.trim().length < LIMITES.contactoMin) e.contactoNombre = "Indica un nombre de contacto.";
    if (!EMAIL_PLAUSIBLE.test(d.email.trim())) e.email = "Escribe un correo válido, por ejemplo nombre@organizacion.org.";
    if (d.password.length < LIMITES.passwordMin) e.password = `La contraseña debe tener al menos ${LIMITES.passwordMin} caracteres.`;
    else if (d.password.length > LIMITES.passwordMax) e.password = `La contraseña no puede superar ${LIMITES.passwordMax} caracteres.`;
    if (d.descripcion.trim().length < LIMITES.descripcionMin) e.descripcion = "Cuéntanos con una frase qué puede aportar tu organización.";
    else if (d.descripcion.trim().length > LIMITES.descripcionMax) e.descripcion = `La descripción no puede superar ${LIMITES.descripcionMax} caracteres.`;
  }
  if (paso === 2) {
    if (d.categorias.length === 0) e.categorias = "Elige al menos una categoría de ayuda.";
  }
  if (paso === 3) {
    if (!d.acuerdo) e.acuerdo = "Para registrarte debes autorizar el tratamiento de datos.";
  }
  return e;
}

/** Primer paso, en orden, que tiene errores; null si todo el formulario es válido. */
export function primerPasoInvalido(d: DatosRegistro): { paso: PasoRegistro; errores: Errores } | null {
  for (const paso of [1, 2, 3] as const) {
    const errores = validarPaso(paso, d);
    if (Object.keys(errores).length > 0) return { paso, errores };
  }
  return null;
}

/** Alterna una categoría conservando el orden de selección. Inmutable. */
export function alternarCategoria(actuales: readonly string[], valor: string): string[] {
  return actuales.includes(valor) ? actuales.filter((c) => c !== valor) : [...actuales, valor];
}

/** Agrega un municipio por su etiqueta; ignora etiquetas desconocidas y duplicados. */
export function agregarZona(
  zonas: readonly Zona[],
  etiqueta: string,
  porEtiqueta: ReadonlyMap<string, string>,
): Zona[] {
  const cod = porEtiqueta.get(etiqueta);
  if (!cod || zonas.some((z) => z.cod === cod)) return [...zonas];
  return [...zonas, { cod, label: etiqueta }];
}

/** Cuerpo exacto que espera POST /api/organizaciones. */
export function aPayload(d: DatosRegistro) {
  return {
    nombre: d.nombre.trim(),
    contactoNombre: d.contactoNombre.trim(),
    email: d.email.trim(),
    password: d.password, // sin trim: los espacios pueden ser parte de una contraseña
    descripcion: d.descripcion.trim(),
    categorias: d.categorias,
    zonaCobertura: d.zonas.map((z) => z.cod),
    acuerdoDatos: d.acuerdo, // refleja la elección real; el servidor exige literal(true)
  };
}

/** Lo que la interfaz debe hacer tras la respuesta del servidor. */
export type ResultadoEnvio =
  | { tipo: "ok" }
  | { tipo: "campos"; paso: PasoRegistro; errores: Errores; mensaje: string }
  | { tipo: "general"; mensaje: string };

const CAMPOS_CONOCIDOS = new Set<string>(Object.keys(PASO_DE_CAMPO));

/** Campo del schema del servidor -> campo del formulario (el servidor dice `zonaCobertura`/`acuerdoDatos`). */
const ALIAS_CAMPO_SERVIDOR: Record<string, keyof DatosRegistro> = {
  zonaCobertura: "zonas",
  acuerdoDatos: "acuerdo",
};

function campoDelFormulario(campoServidor: string): keyof DatosRegistro | null {
  // Un issue de array llega como "zonaCobertura.3": solo importa el primer segmento.
  const base = campoServidor.split(".")[0] ?? "";
  if (ALIAS_CAMPO_SERVIDOR[base]) return ALIAS_CAMPO_SERVIDOR[base];
  return CAMPOS_CONOCIDOS.has(base) ? (base as keyof DatosRegistro) : null;
}

export const MENSAJE_EMAIL_EN_USO =
  "Ya existe una cuenta con ese correo. Si es tuya, ingresa con ella; si no, usa otro correo.";

/**
 * Traduce status + cuerpo JSON del servidor. Nunca lanza: un cuerpo ilegible cae en un mensaje
 * general honesto en vez de dejar la pantalla muda.
 */
export function interpretarRespuesta(status: number, cuerpo: unknown): ResultadoEnvio {
  if (status >= 200 && status < 300) return { tipo: "ok" };

  const c = (cuerpo && typeof cuerpo === "object" ? cuerpo : {}) as {
    error?: unknown;
    codigo?: unknown;
    errores?: unknown;
  };

  if (status === 409 && c.codigo === "EMAIL_EN_USO") {
    return {
      tipo: "campos",
      paso: 1,
      errores: { email: MENSAJE_EMAIL_EN_USO },
      mensaje: MENSAJE_EMAIL_EN_USO,
    };
  }

  if (status === 400 && Array.isArray(c.errores)) {
    const errores: Errores = {};
    for (const item of c.errores) {
      const campo = campoDelFormulario(String((item as { campo?: unknown })?.campo ?? ""));
      const mensaje = String((item as { mensaje?: unknown })?.mensaje ?? "");
      if (campo && mensaje && !errores[campo]) errores[campo] = mensaje;
    }
    const campos = Object.keys(errores) as (keyof DatosRegistro)[];
    if (campos.length > 0) {
      const paso = Math.min(...campos.map((k) => PASO_DE_CAMPO[k])) as PasoRegistro;
      return {
        tipo: "campos",
        paso,
        errores,
        mensaje: "Revisa los datos marcados y vuelve a enviar.",
      };
    }
  }

  if (status === 429) {
    return { tipo: "general", mensaje: "Demasiados intentos seguidos. Espera unos minutos y vuelve a intentar; tus datos siguen aquí." };
  }
  if (status === 409 && typeof c.error === "string") return { tipo: "general", mensaje: c.error };

  return { tipo: "general", mensaje: "No pudimos completar el registro por un problema nuestro. Tus datos siguen aquí: intenta de nuevo en un momento." };
}

export const MENSAJE_FALLO_RED = "No hay conexión con el servidor. Revisa tu internet; tus datos siguen aquí y puedes reintentar.";
