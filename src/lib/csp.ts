/**
 * Content-Security-Policy: única fuente de verdad. La consumen src/proxy.ts (CSP por petición,
 * con nonce) y los tests. No importa nada de Node ni de Next para poder ejecutarse en edge.
 */

/**
 * Origen de los tiles del mapa público. Debe coincidir con el de `ESTILO_OSM` en
 * src/app/(public)/mapa/page.tsx; src/__tests__/headers.test.ts lo verifica leyendo ese archivo,
 * así que cambiar el proveedor de tiles en un solo sitio rompe la build en vez de romper el mapa.
 */
export const ORIGEN_TILES = "https://tile.openstreetmap.org";

/**
 * Interruptor de la CSP. Se despliega en "report-only" (el navegador reporta en consola pero no
 * bloquea nada) hasta verificarla con un navegador real sobre /mapa, /panel y el flujo completo.
 * Pasar a "enforce" es UNA línea, pero antes hay que comprobar dos cosas:
 *  1. Las páginas prerenderizadas estáticamente NO reciben nonce (el nonce se genera por petición);
 *     con 'strict-dynamic' sus scripts quedarían bloqueados. Las páginas deben ser dinámicas
 *     (p. ej. leer headers()) o hay que migrar a CSP basada en hashes.
 *  2. Cero violaciones en consola con la CSP en report-only.
 */
export const CSP_MODO: "report-only" | "enforce" = "report-only";

export const CSP_HEADER_REPORT_ONLY = "Content-Security-Policy-Report-Only";
export const CSP_HEADER_ENFORCE = "Content-Security-Policy";

/** Nombre del header por el que el proxy entrega el nonce a los Server Components. */
export const NONCE_HEADER = "x-nonce";

export function nombreHeaderCsp(modo: typeof CSP_MODO = CSP_MODO): string {
  return modo === "enforce" ? CSP_HEADER_ENFORCE : CSP_HEADER_REPORT_ONLY;
}

interface OpcionesCsp {
  nonce: string;
  /** En desarrollo React/Next necesitan eval para el overlay y el refresco en caliente. */
  desarrollo?: boolean;
}

/** Genera un nonce criptográfico nuevo (128 bits, base64) con Web Crypto, disponible en edge. */
export function generarNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario);
}

export function construirCsp({ nonce, desarrollo = false }: OpcionesCsp): string {
  const scripts = ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"];
  if (desarrollo) scripts.push("'unsafe-eval'");

  const directivas: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": scripts,
    // 'unsafe-inline' en estilos: MapLibre y los estilos en línea de React lo requieren; el
    // riesgo de inyección por CSS es muy inferior al de scripts, que sí van con nonce.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ORIGEN_TILES],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ORIGEN_TILES],
    "worker-src": ["'self'", "blob:"],
    "frame-ancestors": ["'none'"],
    "base-uri": ["'none'"],
    "object-src": ["'none'"],
    "form-action": ["'self'"],
  };

  return Object.entries(directivas)
    .map(([nombre, valores]) => `${nombre} ${valores.join(" ")}`)
    .join("; ");
}
