import { TERMINOS } from "@/content/glosario";

/**
 * Guion del recorrido de 90 segundos de /demo: qué se ve, en qué orden y cuánto dura cada tramo.
 * Una sola fuente de verdad para la página y para los tests (la suma de tramos DEBE dar 90 s).
 *
 * Por qué los primeros 30 s son un solo tramo y sin acciones: es lo que debe bastar para que una
 * persona que llega fría entienda qué es Puente y que nada de lo que ve es real. Si en 30 s no lo
 * entiende, el resto del recorrido no se salva (criterio de comprensión, informe 12 §9).
 *
 * Todo el texto es de cara a visitantes: sin jerga (ver `encontrarJerga`) y sin prometer rescate
 * ni tiempos de llegada.
 */

export const DURACION_GUION_S = 90;
export const DURACION_PRIMER_TRAMO_S = 30;

export interface TramoGuion {
  clave: "que-es" | "pedir" | "mapa" | "panel";
  /** Segundo en que empieza el tramo (inclusive). */
  desdeS: number;
  /** Segundo en que termina el tramo (exclusive). */
  hastaS: number;
  titulo: string;
  texto: string;
  /** Destino del tramo; `null` en el primero, que solo se lee. */
  href: string | null;
  etiquetaEnlace: string | null;
}

export const RUTA_PANEL_DE_EJEMPLO = "/demo/panel";

export const GUION_90_SEGUNDOS: readonly TramoGuion[] = [
  {
    clave: "que-es",
    desdeS: 0,
    hastaS: 30,
    titulo: "Qué es Puente",
    texto:
      "Puente junta a quien necesita ayuda tras un desastre con quien puede darla. El proyecto funciona sin datos reales: " +
      "todos los casos y personas son ficticios y nadie va a responder. Si necesitas ayuda de verdad, llama al 123 en Colombia.",
    href: null,
    etiquetaEnlace: null,
  },
  {
    clave: "pedir",
    desdeS: 30,
    hastaS: 50,
    titulo: "Quien necesita ayuda la pide",
    texto: "Así se ve el formulario. No escribas datos reales: usa datos ficticios.",
    href: "/solicitar",
    etiquetaEnlace: "Ver el formulario",
  },
  {
    clave: "mapa",
    desdeS: 50,
    hastaS: 70,
    titulo: "Cualquiera ve dónde hace falta ayuda",
    texto: "El mapa agrupa los casos por zona y no señala a ninguna persona.",
    href: "/mapa",
    etiquetaEnlace: "Ver el mapa",
  },
  {
    clave: "panel",
    desdeS: 70,
    hastaS: 90,
    titulo: "Una organización organiza la respuesta",
    texto: `Entra con una cuenta de ejemplo y usa «${TERMINOS.tomarCaso}» en un caso ficticio.`,
    href: RUTA_PANEL_DE_EJEMPLO,
    etiquetaEnlace: "Ir al panel de ejemplo",
  },
];
