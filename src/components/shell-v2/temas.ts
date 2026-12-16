// Nombre `temas.ts` a propósito: `apariencia.ts` y `Apariencia.tsx` colisionan en sistemas de archivos
// sin distinción de mayúsculas (Windows/macOS) y el import resolvía al módulo equivocado.
/**
 * Apariencia (tema) de la interfaz v2. Una sola fuente de verdad para el nombre de la cookie y
 * los valores permitidos: la escribe `acciones.ts`, la pinta `Apariencia.tsx` y la lee el layout
 * raíz (src/app/layout.tsx) para poner los atributos de <html> sin parpadeo y sin script en línea.
 *
 * Es una cookie y no localStorage porque el servidor necesita el valor ANTES de renderizar.
 * No guarda nada personal: solo una de cuatro palabras.
 */
export const COOKIE_APARIENCIA = "puente_apariencia";

export const OPCIONES_APARIENCIA = [
  { valor: "claro", etiqueta: "Claro" },
  { valor: "oscuro", etiqueta: "Oscuro" },
  { valor: "alto", etiqueta: "Alto contraste" },
  { valor: "auto", etiqueta: "Automático" },
] as const;

export type Apariencia = (typeof OPCIONES_APARIENCIA)[number]["valor"];

/** Claro: es el que se lee bajo pleno sol, el caso más probable en una emergencia al aire libre. */
export const APARIENCIA_POR_DEFECTO: Apariencia = "claro";

/** Un año: es una preferencia de lectura, no una sesión. */
export const VIGENCIA_COOKIE_APARIENCIA_S = 60 * 60 * 24 * 365;

/** Valida un valor que viene de fuera (formulario o cookie). `null` si no es una opción conocida. */
export function leerApariencia(valor: unknown): Apariencia | null {
  return OPCIONES_APARIENCIA.find((o) => o.valor === valor)?.valor ?? null;
}
