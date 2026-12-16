/**
 * Mapa de superficies protegidas. UNA fuente de verdad para los invariantes de diseño: si se
 * crea una pantalla nueva de persona afectada (p. ej. /sos), se añade AQUÍ y queda cubierta
 * por todos los invariantes a la vez. Las rutas que aún no existen se ignoran sin error.
 */
import { join } from "node:path";
import { SRC } from "./utiles";

/** Carpetas/archivos (desde la raíz) que lee una persona en apuros. */
export const SUPERFICIES_PERSONA_AFECTADA = [
  "src/app/(public)/solicitar",
  "src/app/(public)/sos",
  "src/app/seguimiento",
  "src/components/solicitar",
  "src/components/solicitar-v2",
  "src/components/seguimiento",
  "src/components/seguimiento-v2",
  "src/components/sos",
  "src/components/sos-atrapado",
  "src/components/sos-cerca",
  "src/components/lugar",
  "src/components/vitrina",
  "src/components/SafetyBanner.tsx",
  "src/components/ui",
  "src/components/shell-v2/BarraEmergencia.tsx",
  "src/content/emergencia",
  // Ronda 3: guias por amenaza, persona atrapada, tarjeta, busqueda de personas y recursos.
  "src/content/guias",
  "src/content/atrapado",
  "src/content/buscar-persona.ts",
  "src/components/guias",
  "src/components/prepara",
  "src/app/(public)/buscar-persona",
  "src/app/(public)/recursos",
] as const;

/** Páginas de emergencia: aquí NO puede haber patrocinio, ni en la página ni en lo que carga. */
export const PAGINAS_DE_EMERGENCIA = [
  join(SRC, "app/(public)/solicitar/page.tsx"),
  join(SRC, "app/(public)/sos/page.tsx"),
  join(SRC, "app/(public)/sos/atrapado/page.tsx"),
  join(SRC, "app/(public)/sos/atrapado/ubicacion/page.tsx"),
  join(SRC, "app/(public)/sos/atrapado/dictar/page.tsx"),
  join(SRC, "app/(public)/sos/cerca/page.tsx"),
  join(SRC, "app/seguimiento/[token]/page.tsx"),
  join(SRC, "app/(public)/buscar-persona/page.tsx"),
  join(SRC, "app/(public)/recursos/page.tsx"),
  join(SRC, "app/(public)/recursos/[amenaza]/page.tsx"),
  join(SRC, "app/(public)/recursos/prepara-tu-telefono/page.tsx"),
];

/** Layouts que envuelven esas páginas: también cuentan como "dentro" de la pantalla. */
export const LAYOUTS_ENVOLVENTES = [join(SRC, "app/layout.tsx"), join(SRC, "app/(public)/layout.tsx")];

/** Carpetas de componentes de la interfaz v2 (el rojo se audita aquí). */
export const CARPETAS_V2 = [
  "src/components/ui",
  "src/components/solicitar-v2",
  "src/components/shell-v2",
  "src/components/sos",
  "src/components/sos-atrapado",
  "src/components/sos-cerca",
  "src/components/lugar",
  "src/components/seguimiento-v2",
  "src/components/vitrina",
  "src/components/guias",
  "src/components/prepara",
] as const;
