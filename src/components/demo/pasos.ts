import { TOKEN_SEGUIMIENTO_DEMO } from "@/core/demo/constantes";
import { TERMINOS } from "@/content/glosario";
import { RUTA_PANEL_DE_EJEMPLO } from "@/core/demo/guion-90s";

/**
 * Los 5 pasos del recorrido de 60 s. Se calculan en el SERVIDOR y se pasan al componente cliente
 * como datos: así el token de seguimiento de ejemplo y `node:crypto` (que arrastra constantes.ts)
 * nunca entran al bundle del navegador.
 */

export type ClavePaso = "pedir" | "mapa" | "entrar" | "tomar" | "seguimiento";

export interface PasoRecorrido {
  clave: ClavePaso;
  titulo: string;
  descripcion: string;
  /** Destino del paso. `entrar` no navega: invoca la server action de entrada de ejemplo. */
  href: string;
  etiquetaAccion: string;
}

export interface OpcionesRecorrido {
  /** true solo con PUENTE_MODO=demo: el paso 3 (entrada de ejemplo) no existe en otro modo. */
  entradaDemoDisponible: boolean;
}

const TODOS: readonly PasoRecorrido[] = [
  {
    clave: "pedir",
    titulo: "Pide ayuda",
    descripcion: "Mira el formulario que llenaría una persona afectada. Casi todo se elige con toques. En la demostración no se guarda nada: no escribas datos reales.",
    href: "/solicitar",
    etiquetaAccion: "Abrir el formulario",
  },
  {
    clave: "mapa",
    titulo: "Mira el mapa",
    descripcion: "Las zonas con casos aparecen agrupadas y sin señalar a nadie. Así ve la situación cualquier persona, sin cuenta.",
    href: "/mapa",
    etiquetaAccion: "Abrir el mapa",
  },
  {
    clave: "entrar",
    titulo: "Entra como coordinador de ejemplo",
    descripcion: "Con un clic entras al panel con una cuenta ficticia. No necesitas contraseña ni datos tuyos.",
    href: "/ingresar",
    etiquetaAccion: "Entrar como coordinador de ejemplo",
  },
  {
    clave: "tomar",
    titulo: `${TERMINOS.tomarCaso} y abre el hilo`,
    descripcion: `Dentro del panel, usa «${TERMINOS.tomarCaso}» en un caso de ejemplo y abre el hilo mediado: así se habla con quien pidió ayuda sin ver su teléfono.`,
    // La puerta de ejemplo, no /panel: quien llega aquí sin haber entrado caería en el inicio de sesión.
    href: RUTA_PANEL_DE_EJEMPLO,
    etiquetaAccion: "Ir al panel de ejemplo",
  },
  {
    clave: "seguimiento",
    titulo: "Míralo como quien pidió ayuda",
    descripcion: "Este es el enlace privado que recibe la persona: el estado de su caso y la conversación con quien la atiende. Aquí ves lo que escribiste en el panel; el «caso de ejemplo» de la portada es este mismo caso en solo lectura.",
    href: `/seguimiento/${TOKEN_SEGUIMIENTO_DEMO}`,
    etiquetaAccion: "Ver el seguimiento",
  },
];

export function pasosRecorrido({ entradaDemoDisponible }: OpcionesRecorrido): PasoRecorrido[] {
  return TODOS.filter((p) => entradaDemoDisponible || p.clave !== "entrar");
}
