/**
 * Formas de sumarse a Puente: aliarse como empresa, contribuir y correrlo. ÚNICA fuente de estos
 * textos: los pintan la portada-vitrina, /para-empresas y /apoyar.
 *
 * Reglas (src/content/__tests__/participar.test.ts): sin cifras, beneficios, facturas ni
 * deducciones inventadas; "aliado", nunca "socio" (un aporte no da participación); cada comando
 * existe en CONTRIBUTING.md; nada de esto se muestra en /sos, /solicitar ni seguimiento.
 */
import { URL_CONTRIBUIR, URL_ISSUES, URL_REPOSITORIO, urlEnRepo } from "./enlaces-proyecto";

export interface EnlaceExterno {
  texto: string;
  url: string;
}

export const ALIARSE = {
  titulo: "Aliarse con el proyecto",
  introduccion:
    "Una empresa u organización puede sumarse como aliada, con trabajo, con servicios o con apoyo económico. Se empieza con una conversación, sin compromiso.",
  formas: [
    "Validar un caso de uso: contarnos cómo coordinan hoy y qué les falta.",
    "Prestar horas de su equipo para revisar código, seguridad o accesibilidad.",
    "Donar un servicio, por ejemplo asesoría jurídica o traducción revisada.",
    "Patrocinar el desarrollo del código en GitHub Sponsors.",
  ],
  limites:
    "Ser aliado no da participación en el proyecto ni acceso a casos o a datos. Hoy no hay una entidad legal y no podemos emitir factura.",
} as const;

export const CONTRIBUIR = {
  titulo: "Contribuye",
  introduccion: "No hace falta programar: también sirve probar y contar qué no se entiende.",
  enlaces: [
    { texto: "Ver tareas abiertas", url: URL_ISSUES },
    { texto: "Guía para contribuir", url: URL_CONTRIBUIR },
    { texto: "Código fuente", url: URL_REPOSITORIO },
  ] satisfies EnlaceExterno[],
} as const;

export const CORRELO = {
  titulo: "Córrelo en tu equipo",
  introduccion:
    "Necesitas Node y PostgreSQL. Antes de sembrar los datos de ejemplo, completa el archivo .env.local.",
  comandos: [
    `git clone ${URL_REPOSITORIO}.git`,
    "cd puente",
    "npm ci",
    "cp .env.example .env.local",
    "npm run db:push",
    "npm run db:seed:demo",
    "npm run dev",
  ],
  estado: "Nadie ha confirmado todavía este recorrido en una máquina ajena. Si algo falla, abre un tema.",
  guia: { texto: "Instrucciones completas", url: urlEnRepo("CONTRIBUTING.md#primeros-pasos") } satisfies EnlaceExterno,
} as const;

/**
 * Canal privado para quien no quiere (o no puede) escribir en público. `null` hasta que la persona
 * a cargo del proyecto dé el dato: inventar un correo o un perfil sería peor que no tenerlo.
 * Con `{ texto, url }` aparece solo en /para-empresas.
 */
export const CONTACTO_PRIVADO: EnlaceExterno | null = null;

export interface Captura {
  archivo: string;
  alt: string;
  pie: string;
}

/** Capturas reales de la demo (las genera scripts/capturas-demo.mjs). Todas con datos de ejemplo. */
export const ANCHO_CAPTURA = 390;
export const ALTO_CAPTURA = 780;
export const CAPTURAS: readonly Captura[] = [
  {
    archivo: "/capturas/pedir-ayuda.png",
    alt: "Pantalla para pedir ayuda con las opciones de necesidad: rescate, atención médica, agua y comida.",
    pie: "Pedir ayuda con toques",
  },
  {
    archivo: "/capturas/mapa.png",
    alt: "Mapa por zonas con solicitudes agrupadas, sin señalar casas.",
    pie: "Mapa por zonas",
  },
  {
    archivo: "/capturas/sos.png",
    alt: "Pantalla de emergencia con el botón para llamar antes que cualquier otra cosa.",
    pie: "Emergencia: llamar primero",
  },
];
