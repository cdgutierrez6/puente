/**
 * Matriz responsive y mapa de rutas: FUENTE ÚNICA para todos los specs E2E.
 * La matriz sale de la regla del proyecto (320→1920, vertical y horizontal); un spec que necesite
 * otro tamaño lo declara aquí, no con un número suelto en el test.
 */

export interface VistaMatriz {
  /** Etiqueta legible en el nombre del test. */
  nombre: string;
  ancho: number;
  alto: number;
}

export const MATRIZ: readonly VistaMatriz[] = [
  { nombre: "320x568 (móvil mínimo)", ancho: 320, alto: 568 },
  { nombre: "360x640 (Android común)", ancho: 360, alto: 640 },
  { nombre: "390x844 (iPhone)", ancho: 390, alto: 844 },
  { nombre: "844x390 (móvil horizontal)", ancho: 844, alto: 390 },
  { nombre: "768x1024 (tableta)", ancho: 768, alto: 1024 },
  { nombre: "1280x800 (portátil)", ancho: 1280, alto: 800 },
  { nombre: "1920x1080 (escritorio)", ancho: 1920, alto: 1080 },
];

/** Vista móvil de referencia para los recorridos (el caso de uso real de una víctima). */
export const VISTA_MOVIL: VistaMatriz = MATRIZ[2];
export const VISTA_ESCRITORIO: VistaMatriz = MATRIZ[5];

import { EJEMPLOS_RUTAS_DINAMICAS, RUTAS_NUEVAS_R2, RUTAS_NUEVAS_R3 } from "./navegacion";

/**
 * Rutas públicas que la matriz y los invariantes recorren. Cada una debe renderizar el aviso de
 * demo y el 123. `/seguimiento/<token>` va aparte porque su token es el del caso de ejemplo.
 */
export const RUTAS_PUBLICAS = [
  "/",
  "/demo",
  "/solicitar",
  "/mapa",
  "/ayudar",
  "/ayudar/registro",
  "/recursos",
  "/preguntas-frecuentes",
  "/confianza",
  "/ingresar",
  // Rondas 2 y 3: vienen de navegacion.ts (única lista), así una ruta nueva entra a la matriz
  // sin editar dos sitios. Todas llevan el aviso de demo y el 123 (lo dan los layouts públicos).
  ...RUTAS_NUEVAS_R2,
  ...RUTAS_NUEVAS_R3,
  ...EJEMPLOS_RUTAS_DINAMICAS,
] as const;

/**
 * Credencial pública del caso de ejemplo del recorrido (src/core/demo/constantes.ts). Se repite
 * aquí a propósito: importar desde src arrastraría node:crypto y el alias "@" al runner de
 * Playwright. `invariantes-demo.spec.ts` comprueba que sigue abriendo un caso real, así que si el
 * valor de src cambia, ese test falla en vez de quedar desfasado en silencio.
 */
export const TOKEN_SEGUIMIENTO_DEMO = "demo-seguimiento-ejemplo-sin-datos-reales-1";
export const RUTA_SEGUIMIENTO_DEMO = `/seguimiento/${TOKEN_SEGUIMIENTO_DEMO}`;
/** Alias de solo lectura del mismo caso (el que enlazan la portada y /solicitar). */
export const RUTA_EJEMPLO_SOLO_LECTURA = "/seguimiento/demo-seguimiento-ejemplo-solo-lectura-00001";

/** Mínimo de zonas que el seed demo debe publicar en el mapa (k-anonimato k=5 respetado). */
export const ZONAS_MINIMAS_DEMO = 5;
