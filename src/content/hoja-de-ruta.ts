/**
 * Hoja de ruta PÚBLICA de Puente (se publica en /hoja-de-ruta). Fuente única: la página y sus
 * pruebas solo leen este archivo; para cambiar el estado de algo se edita aquí y en ningún otro sitio.
 *
 * Reglas de esta lista (las vigila `hoja-de-ruta/__tests__`):
 * 1. Tres estados, en palabras: "hecho", "en curso" y "no existe". "Hecho" significa que está en
 *    el código con pruebas, SIN DATOS REALES; no significa que se haya probado con personas reales.
 * 2. TODO ítem enlaza al menos una evidencia (un ADR, un documento o un archivo del repositorio)
 *    y la prueba comprueba que ese archivo existe. Un ítem "hecho" exige evidencia de código,
 *    de prueba o de ADR: un documento de planes no demuestra que algo exista.
 * 3. No se inventan enlaces: si algo no tiene issue en GitHub, no se pone un número de issue.
 *    La evidencia es una ruta real del repositorio.
 * 4. Sin fechas de entrega ni promesas: solo orden de prioridad. Prometer fechas que no
 *    controlamos es lo mismo que inventar una cifra.
 */
import { URL_REPOSITORIO } from "./enlaces-proyecto";


export type EstadoItem = "hecho" | "en-curso" | "no-existe";

/** Qué tipo de prueba aporta una evidencia. Solo `plan` NO basta para marcar algo como "hecho". */
export type TipoEvidencia = "codigo" | "prueba" | "adr" | "documento" | "plan";

export interface Evidencia {
  tipo: TipoEvidencia;
  /** Ruta desde la raíz del repositorio (la prueba comprueba que existe). */
  ruta: string;
  /** Texto del enlace, entendible sin conocer el repositorio. */
  etiqueta: string;
}

export interface ItemHojaDeRuta {
  id: string;
  area: AreaHojaDeRuta;
  titulo: string;
  estado: EstadoItem;
  /** Una o dos frases, sin jerga. Dice también lo que NO se ha comprobado. */
  detalle: string;
  evidencia: readonly [Evidencia, ...Evidencia[]];
}

export type AreaHojaDeRuta = "pedir-ayuda" | "coordinacion" | "privacidad" | "alcance" | "proyecto-abierto";

export const TITULO_AREA: Record<AreaHojaDeRuta, string> = {
  "pedir-ayuda": "Pedir ayuda",
  coordinacion: "Coordinar la ayuda",
  privacidad: "Privacidad y seguridad",
  alcance: "Más países y más canales",
  "proyecto-abierto": "Proyecto abierto y verificable",
};

export const ORDEN_AREAS: readonly AreaHojaDeRuta[] = [
  "pedir-ayuda",
  "coordinacion",
  "privacidad",
  "alcance",
  "proyecto-abierto",
];

export const ETIQUETA_ESTADO_ITEM: Record<EstadoItem, string> = {
  hecho: "Hecho, sin datos reales",
  "en-curso": "En curso",
  "no-existe": "No existe todavía",
};

export const ORDEN_ESTADOS: readonly EstadoItem[] = ["hecho", "en-curso", "no-existe"];

/**
 * Dirección base de los enlaces a evidencia. La URL vive en un solo lugar (enlaces-proyecto.ts);
 * se reexporta aquí para que quienes ya importaban de este módulo no cambien.
 */
export { URL_REPOSITORIO };

/**
 * Enlace público a una evidencia. `HEAD` apunta a la rama principal: un archivo que solo existe
 * en una rama sin fusionar dará 404 hasta que se fusione (eso se dice en la página).
 */
export function urlEvidencia(ruta: string): string {
  return `${URL_REPOSITORIO}/blob/HEAD/${ruta.split("/").map(encodeURIComponent).join("/")}`;
}

export const HOJA_DE_RUTA: readonly ItemHojaDeRuta[] = [
  /* ---------------------------------------------------------------- Pedir ayuda */
  {
    id: "solicitud-de-ayuda",
    area: "pedir-ayuda",
    titulo: "Pedir ayuda desde el celular, con pocos datos",
    estado: "hecho",
    detalle:
      "Hay un formulario corto y una clasificación por reglas. Mientras no haya datos reales, rechaza datos personales y las solicitudes ficticias se borran en el reinicio diario.",
    evidencia: [
      { tipo: "codigo", ruta: "src/core/intake", etiqueta: "Código de la solicitud" },
      { tipo: "codigo", ruta: "src/app/(public)/solicitar", etiqueta: "Pantalla de solicitud" },
    ],
  },
  {
    id: "seguimiento-del-caso",
    area: "pedir-ayuda",
    titulo: "Seguir el caso con un enlace personal, sin crear cuenta",
    estado: "hecho",
    detalle:
      "El enlace personal para ver el estado de la solicitud está hecho en el código, con pruebas. Donde el envío ficticio está activado, puedes enviar una solicitud de prueba y abrir su seguimiento; el enlace vence a las 24 horas.",
    evidencia: [{ tipo: "codigo", ruta: "src/app/seguimiento/[token]", etiqueta: "Pantalla de seguimiento" }],
  },
  {
    id: "interfaz-nueva",
    area: "pedir-ayuda",
    titulo: "Rediseño de la interfaz: más claro, con botones grandes y sin depender del color",
    estado: "en-curso",
    detalle:
      "Los componentes base y el menú nuevo ya están en el código, detrás de un interruptor de configuración (PUENTE_UI). El sitio público ya se sirve con la interfaz nueva; si el interruptor no se define, el código arranca con la anterior. Falta probarla con personas y en más navegadores.",
    evidencia: [
      { tipo: "codigo", ruta: "src/components/shell-v2", etiqueta: "Cabecera y menú nuevos" },
      { tipo: "codigo", ruta: "src/components/ui", etiqueta: "Componentes base" },
      { tipo: "prueba", ruta: "src/__tests__/diseno", etiqueta: "Pruebas de reglas de diseño" },
    ],
  },
  {
    id: "numeros-de-emergencia",
    area: "pedir-ayuda",
    titulo: "Número local de emergencia primero, también fuera de Colombia",
    estado: "en-curso",
    detalle:
      "Existe un registro de números por país con aviso cuando un número no está confirmado. La pantalla /sos (nivel 0) ya lo usa. Falta que cada número se verifique con su fuente oficial.",
    evidencia: [
      { tipo: "codigo", ruta: "src/content/emergencia", etiqueta: "Registro de números" },
      { tipo: "documento", ruta: "docs/investigacion-2026-12/04-numeros-emergencia-e-i18n.md", etiqueta: "Investigación de números" },
    ],
  },
  {
    id: "pantalla-sos",
    area: "pedir-ayuda",
    titulo: "Pantalla de SOS: llamar primero y compartir tu ubicación con alguien de confianza",
    estado: "hecho",
    detalle:
      "La pantalla /sos (nivel 0) muestra primero el número local de emergencia, y hay guías para quien está atrapado o ve a alguien atrapado cerca. Solo son páginas y llamadas: no crean casos ni guardan nada, y no avisan a Puente. Sin probar con personas.",
    evidencia: [
      { tipo: "codigo", ruta: "src/app/(public)/sos", etiqueta: "Pantallas de SOS" },
      { tipo: "prueba", ruta: "src/app/(public)/sos/__tests__/sos.test.ts", etiqueta: "Pruebas de la pantalla de SOS" },
      { tipo: "adr", ruta: "docs/adr/0003-sos-puerta-de-entrada.md", etiqueta: "ADR-0003: el SOS como puerta de entrada" },
    ],
  },
  {
    id: "aviso-a-puente",
    area: "pedir-ayuda",
    titulo: "Avisar a Puente desde el SOS (alertas atendidas por personas)",
    estado: "no-existe",
    detalle:
      "No existe el aviso a Puente (niveles 1 y 2 del ADR-0003): nadie atiende alertas, así que ninguna pantalla lo ofrece. Solo se abrirá cuando haya personas reales de turno.",
    evidencia: [{ tipo: "adr", ruta: "docs/adr/0003-sos-puerta-de-entrada.md", etiqueta: "ADR-0003: el SOS como puerta de entrada" }],
  },

  /* ---------------------------------------------------------------- Coordinar */
  {
    id: "mapa-por-zona",
    area: "coordinacion",
    titulo: "Mapa público por zona, nunca por persona",
    estado: "hecho",
    detalle: "El mapa solo muestra zonas con al menos 5 solicitudes, para que sea más difícil identificar a alguien.",
    evidencia: [
      { tipo: "adr", ruta: "docs/adr/0002-mapa-k-anonimato.md", etiqueta: "ADR-0002: mapa por zonas" },
      { tipo: "codigo", ruta: "src/core/zones", etiqueta: "Código del mapa" },
    ],
  },
  {
    id: "panel-de-coordinacion",
    area: "coordinacion",
    titulo: "Panel para organizaciones: tomar casos y sugerir quién ayuda",
    estado: "hecho",
    detalle: "El sistema sugiere y una persona decide. Hoy funciona con datos de ejemplo y no hay organizaciones aliadas reales.",
    evidencia: [
      { tipo: "codigo", ruta: "src/app/panel", etiqueta: "Panel de coordinación" },
      { tipo: "codigo", ruta: "src/core/matching", etiqueta: "Sugerencias de emparejamiento" },
    ],
  },
  {
    id: "mensajes-en-la-web",
    area: "coordinacion",
    titulo: "Mensajes entre organización y persona, dentro de la web",
    estado: "hecho",
    detalle: "La conversación pasa por Puente, así que nadie recibe el teléfono de la otra parte.",
    evidencia: [{ tipo: "codigo", ruta: "src/core/relay", etiqueta: "Código de mensajería" }],
  },
  {
    id: "aliados-reales",
    area: "coordinacion",
    titulo: "Organizaciones y coordinadores aliados",
    estado: "no-existe",
    detalle: "No hay convenios firmados. Es trabajo humano de personas y organizaciones, no solo código.",
    evidencia: [{ tipo: "documento", ruta: "README.md", etiqueta: "Lo que no existe todavía, en el README" }],
  },

  /* ---------------------------------------------------------------- Privacidad */
  {
    id: "contacto-auditado",
    area: "privacidad",
    titulo: "Contacto visible solo para quien toma el caso, con registro",
    estado: "hecho",
    detalle: "El teléfono y la dirección se revelan desde el servidor y cada acceso queda registrado.",
    evidencia: [{ tipo: "codigo", ruta: "src/core/privacy/reveal.ts", etiqueta: "Código que revela el contacto" }],
  },
  {
    id: "demo-sin-escrituras",
    area: "privacidad",
    titulo: "Sin datos reales, no se piden datos personales a quien visita",
    estado: "hecho",
    detalle:
      "El texto de una solicitud no se guarda; los mensajes de una conversación de prueba sí, hasta el reinicio diario, y el detector de datos personales no lo reconoce todo. Una prueba falla si una ruta de escritura no tiene su guarda.",
    evidencia: [
      { tipo: "prueba", ruta: "src/test/invariantes/demo-escrituras.test.ts", etiqueta: "Prueba de las guardas de escritura" },
      { tipo: "codigo", ruta: "src/lib/modo.ts", etiqueta: "Modo de operación" },
    ],
  },
  {
    id: "datos-reales",
    area: "privacidad",
    titulo: "Recibir datos de personas reales",
    estado: "no-existe",
    detalle:
      "Bloqueado hasta cerrar la lista de pendientes: cifrado activo en el entorno, acuerdo de tratamiento de datos con el proveedor de IA y revisión legal.",
    evidencia: [
      { tipo: "codigo", ruta: "src/content/estado-piloto.ts", etiqueta: "Lista pública de pendientes del piloto" },
      { tipo: "documento", ruta: "docs/DEUDA.md", etiqueta: "Deuda técnica verificada" },
    ],
  },
  {
    id: "informe-de-seguridad",
    area: "privacidad",
    titulo: "Política de seguridad y canal para reportar fallos",
    estado: "hecho",
    detalle: "Hay una política escrita que dice cómo reportar una vulnerabilidad. Todavía no hay una auditoría externa.",
    evidencia: [{ tipo: "documento", ruta: "SECURITY.md", etiqueta: "Política de seguridad" }],
  },

  /* ---------------------------------------------------------------- Alcance */
  {
    id: "geografia-mundial",
    area: "alcance",
    titulo: "Cobertura fuera de Colombia",
    estado: "en-curso",
    detalle:
      "El diseño y el esquema de datos están escritos, pero no se han aplicado a una base real. Hoy la cobertura fina es solo Colombia.",
    evidencia: [
      { tipo: "adr", ruta: "docs/adr/0004-geografia-mundial-aditiva.md", etiqueta: "ADR-0004: geografía mundial" },
      { tipo: "codigo", ruta: "src/core/geo", etiqueta: "Código de geografía" },
    ],
  },
  {
    id: "whatsapp",
    area: "alcance",
    titulo: "Mensajes por WhatsApp",
    estado: "no-existe",
    detalle: "No hay número ni cuenta. Hoy todo pasa por la web.",
    evidencia: [{ tipo: "documento", ruta: "README.md", etiqueta: "Lo que no existe todavía, en el README" }],
  },
  {
    id: "ia-con-datos-reales",
    area: "alcance",
    titulo: "Inteligencia artificial para clasificar casos reales",
    estado: "no-existe",
    detalle: "Está apagada. No se activará con datos reales sin un acuerdo firmado y una autorización explícita.",
    evidencia: [{ tipo: "codigo", ruta: "src/content/estado-piloto.ts", etiqueta: "Lista pública de pendientes del piloto" }],
  },

  /* ---------------------------------------------------------------- Proyecto abierto */
  {
    id: "comunidad-y-licencia",
    area: "proyecto-abierto",
    titulo: "Código abierto con licencia AGPL-3.0, guía para contribuir y código de conducta",
    estado: "hecho",
    detalle: "Cualquiera puede leer el código, usarlo y proponer cambios; quien lo ofrezca como servicio publica sus cambios.",
    evidencia: [
      { tipo: "documento", ruta: "LICENSE", etiqueta: "Licencia AGPL-3.0" },
      { tipo: "documento", ruta: "CONTRIBUTING.md", etiqueta: "Cómo contribuir" },
      { tipo: "documento", ruta: "CODE_OF_CONDUCT.md", etiqueta: "Código de conducta" },
    ],
  },
  {
    id: "comprobacion-automatica",
    area: "proyecto-abierto",
    titulo: "Comprobaciones automáticas en cada cambio (pruebas, tipos y revisión de dependencias)",
    estado: "hecho",
    detalle:
      "El flujo se ejecuta en GitHub con cada cambio y cualquiera puede ver sus resultados en la pestaña Actions del repositorio.",
    evidencia: [{ tipo: "codigo", ruta: ".github/workflows/ci.yml", etiqueta: "Flujo de comprobación" }],
  },
  {
    id: "probar-y-autoalojar",
    area: "proyecto-abierto",
    titulo: "Probar Puente en un clic y montarlo en servidor propio",
    estado: "en-curso",
    detalle:
      "Las guías y el entorno de pruebas existen, pero no se han seguido de punta a punta en una máquina ajena. Sí hay un sitio público en línea, con datos ficticios.",
    evidencia: [
      { tipo: "documento", ruta: "docs/AUTOALOJAMIENTO.md", etiqueta: "Guía de autoalojamiento" },
      { tipo: "documento", ruta: "docs/SANDBOX.md", etiqueta: "Entorno de pruebas" },
    ],
  },
  {
    id: "paginas-de-apoyo-y-empresas",
    area: "proyecto-abierto",
    titulo: "Páginas para apoyar el proyecto (/apoyar) y para que una empresa lo evalúe (/para-empresas)",
    estado: "hecho",
    detalle:
      "Las dos páginas existen y tienen pruebas. /apoyar dice que apoyar el software no es donar a las personas damnificadas. No hay empresas evaluándolo ni convenios.",
    evidencia: [
      { tipo: "codigo", ruta: "src/app/(public)/apoyar", etiqueta: "Página de apoyo" },
      { tipo: "codigo", ruta: "src/app/(public)/para-empresas", etiqueta: "Página para empresas" },
      { tipo: "prueba", ruta: "src/app/(public)/apoyar/__tests__/apoyar.test.ts", etiqueta: "Pruebas de la página de apoyo" },
      { tipo: "prueba", ruta: "src/app/(public)/para-empresas/__tests__/para-empresas.test.ts", etiqueta: "Pruebas de la página para empresas" },
    ],
  },
  {
    id: "costos-verificados",
    area: "proyecto-abierto",
    titulo: "Costos publicados confirmados en su fuente",
    estado: "en-curso",
    detalle:
      "/apoyar muestra los costos de infraestructura como estimados, cada uno con su fuente. Falta que una persona abra cada fuente y confirme el precio.",
    evidencia: [{ tipo: "codigo", ruta: "src/content/apoyo-hitos.ts", etiqueta: "Costos, fuentes y estado de verificación" }],
  },
  {
    id: "simulacro-de-campo",
    area: "proyecto-abierto",
    titulo: "Simulacro con personas de turno que mida cuánto tarda la primera respuesta",
    estado: "no-existe",
    detalle: "No se ha hecho ninguno. Sin esa medición no se puede prometer ni publicar un tiempo de respuesta.",
    evidencia: [{ tipo: "plan", ruta: "docs/investigacion-2026-12/20-plan-maestro.md", etiqueta: "Plan de trabajo" }],
  },
];

/** Ítems de un estado, en el orden en que están escritos. */
export function itemsPorEstado(estado: EstadoItem): ItemHojaDeRuta[] {
  return HOJA_DE_RUTA.filter((i) => i.estado === estado);
}

/** Ítems de un área, en el orden en que están escritos. */
export function itemsPorArea(area: AreaHojaDeRuta): ItemHojaDeRuta[] {
  return HOJA_DE_RUTA.filter((i) => i.area === area);
}

/** Evidencia que demuestra que algo existe (un plan no cuenta). */
export const TIPOS_QUE_DEMUESTRAN: readonly TipoEvidencia[] = ["codigo", "prueba", "adr", "documento"];
