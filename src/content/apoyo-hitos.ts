/**
 * Rendición de cuentas de /apoyar: costos de infraestructura (con fuente y fecha), hitos que el
 * apoyo financiaría y los textos de esa sección. Una sola fuente de verdad: la vista solo pinta
 * lo que hay aquí y los tests (src/content/__tests__/apoyo-hitos.test.ts) vigilan sus invariantes.
 *
 * Reglas que este archivo protege:
 *  - Ninguna cifra sin fuente: toda línea de costo lleva URL https y la fecha del dato.
 *  - "verificado" SOLO si alguien abrió la fuente y confirmó el precio: entonces `fechaVerificacion`
 *    lleva esa fecha (y un test lo exige). Mientras `fechaVerificacion` sea null, la línea es
 *    "estimado": la cifra viene del diseño del proyecto y la página no afirma haberla consultado.
 *  - Los textos NO llevan números (ni en cifras ni en palabras): toda cifra vive en un campo de
 *    datos, para que cada una tenga su fuente. Tampoco llevan fechas de entrega, compromisos de
 *    cadencia, recompensas ni promesas (lo decide el dueño).
 *  - Este archivo no importa de apoyo.ts: apoyo.ts importa de aquí (así no hay ciclo).
 *
 * Quién verificó: asistente de IA, el día de FECHA_PRECIOS_LEIDOS, leyendo las páginas de
 * `precioFuentes`. PENDIENTE: confirmar el precio del dominio (el registrador no lo publica ahí) y
 * volver a leer las páginas si pasa mucho tiempo: los precios cambian.
 */
import { URL_REPOSITORIO, urlEnRepo } from "./enlaces-proyecto";

/**
 * AAAA-MM-DD en que se abrieron las páginas de precios y se leyó la cifra (vercel.com, neon.com,
 * stadiamaps.com y maptiler.com). La del registrador de dominios no mostraba precio.
 */
export const FECHA_PRECIOS_LEIDOS = "2026-12-26";

/** AAAA-MM-DD del diseño del que se copiaron las cifras. NO es una fecha de consulta a la fuente. */
export const FECHA_DISENO_COSTOS = "2026-12-17";

export type TipoDeCifra = "verificado" | "estimado";

export interface LineaDeCosto {
  /** Qué es, en una frase corta. Las salvedades van en `salvedad`, no aquí. */
  concepto: string;
  /** Centavos de USD por mes, entero (misma convención que el libro de fondos). */
  centavos: number;
  /** "verificado" = el precio de lista se confirmó en la fuente (no es el gasto de Puente). */
  tipo: TipoDeCifra;
  /** Páginas de donde sale el PRECIO: siempre https. */
  precioFuentes: readonly string[];
  /** Páginas que solo dan contexto (política, alternativas, mercado): no son un precio. */
  contextoFuentes: readonly string[];
  /** AAAA-MM-DD del diseño del que se tomó la cifra. */
  fechaDelDato: string;
  /** AAAA-MM-DD en que alguien abrió `precioFuentes` y confirmó la cifra; null = nadie lo ha hecho. */
  fechaVerificacion: string | null;
  /** Lo que no sabemos de esta línea; se muestra bajo la línea, separado del concepto. */
  salvedad: string;
}

/**
 * Costo ESTIMADO de operar con garantías (no es el gasto de hoy). Solo infraestructura: comisión de
 * GitHub, impuestos, WhatsApp, abogado, auditoría y revisión de expertos quedan fuera porque no se
 * pudieron verificar o no tienen cotización.
 */
export const LINEAS_DE_COSTO: readonly LineaDeCosto[] = [
  {
    concepto: "Hosting Vercel, plan Pro (un asiento)",
    centavos: 2000,
    tipo: "verificado",
    precioFuentes: ["https://vercel.com/pricing"],
    contextoFuentes: ["https://vercel.com/legal/terms"],
    fechaDelDato: FECHA_DISENO_COSTOS,
    fechaVerificacion: FECHA_PRECIOS_LEIDOS,
    salvedad:
      "Es el precio de lista; el uso por encima del crédito incluido se cobra aparte. No verificamos qué plan usa Puente hoy ni si el plan gratuito permite recibir patrocinios.",
  },
  {
    concepto: "Base de datos Neon (Postgres), plan Launch",
    centavos: 1600,
    tipo: "verificado",
    precioFuentes: ["https://neon.com/pricing"],
    contextoFuentes: [],
    fechaDelDato: FECHA_DISENO_COSTOS,
    fechaVerificacion: FECHA_PRECIOS_LEIDOS,
    salvedad:
      "El plan se cobra por uso y no tiene mínimo: la cifra es el ejemplo de proyecto pequeño que publica el proveedor, no una medición de Puente. No verificamos el plan actual.",
  },
  {
    concepto: "Teselas de mapa con uso comercial permitido (Stadia Maps, plan Starter)",
    centavos: 2000,
    tipo: "verificado",
    precioFuentes: ["https://stadiamaps.com/pricing/", "https://www.maptiler.com/cloud/pricing/"],
    contextoFuentes: ["https://operations.osmfoundation.org/policies/tiles/"],
    fechaDelDato: FECHA_DISENO_COSTOS,
    fechaVerificacion: FECHA_PRECIOS_LEIDOS,
    salvedad:
      "Es el precio de lista mensual; la página indica que admite uso comercial. La alternativa MapTiler Flex cuesta más. No sabemos cuántas peticiones genera una sesión de mapa ni si hará falta pagar. La política de teselas de OpenStreetMap explica por qué no se usa su servidor comunitario; no es un precio.",
  },
  {
    concepto: "Dominio propio .com (precio anual dividido en doce meses)",
    centavos: 93,
    tipo: "estimado",
    precioFuentes: ["https://www.cloudflare.com/products/registrar/"],
    contextoFuentes: ["https://www.openprovider.com/blog/com-price-increase-domain-resellers"],
    fechaDelDato: FECHA_DISENO_COSTOS,
    fechaVerificacion: null,
    salvedad:
      "La página del registrador no muestra un precio para estos dominios, así que sigue sin confirmar. La cifra es un costo mayorista que cita un blog de revendedores (contexto, no fuente oficial).",
  },
];

/** Suma de las líneas: de aquí sale la meta; nunca se escribe a mano. */
export const COSTO_ESTIMADO_MENSUAL_CENTAVOS = LINEAS_DE_COSTO.reduce((total, l) => total + l.centavos, 0);

/* ------------------------------------------------------------------------------------------
 * Hitos
 * ---------------------------------------------------------------------------------------- */

export type EstadoHito = "en-curso" | "falta-persona" | "no-existe";

export interface EvidenciaHito {
  /** Ruta dentro del repositorio. */
  ruta: string;
  etiqueta: string;
  /** Una carpeta se enlaza con /tree/, un archivo con /blob/. */
  tipo: "archivo" | "carpeta";
}

export interface Hito {
  id: string;
  titulo: string;
  descripcion: string;
  queFinancia: string;
  estado: EstadoHito;
  /** `true` = hace falta una persona (revisar, decidir, firmar) que el dinero no reemplaza. */
  necesitaHumano: boolean;
  evidencia: readonly EvidenciaHito[];
  /** Costo mensual ESTIMADO en centavos (precio de lista; ver LINEAS_DE_COSTO); `null` = no verificado. */
  costoMensualCentavos: number | null;
  /** Página de donde sale el costo; obligatoria cuando hay costo. */
  costoFuentes: readonly string[];
  /** Qué se sabe y qué no del costo. Sin números: la cifra va en `costoMensualCentavos`. */
  notaCosto: string;
}

const archivo = (ruta: string, etiqueta: string): EvidenciaHito => ({ ruta, etiqueta, tipo: "archivo" });
const carpeta = (ruta: string, etiqueta: string): EvidenciaHito => ({ ruta, etiqueta, tipo: "carpeta" });

/** Orden por dependencia: cada hito apoya al siguiente. Sin fechas, a propósito. */
export const HITOS: readonly Hito[] = [
  {
    id: "costo-y-meta",
    titulo: "Saber cuánto cuesta mantener el sitio público y publicar la meta",
    descripcion:
      "Convertir el costo estimado de infraestructura en una meta pública con su fuente, y empezar a anotar cada ingreso y gasto en el libro de fondos. Hoy no hay ni meta ni movimientos registrados.",
    queFinancia:
      "Nada directamente: es el cimiento de las cuentas. Permite que cada aporte posterior se vea contra un costo con fuente. Lo que sí necesita es que el dueño del proyecto decida qué planes contratar.",
    estado: "en-curso",
    necesitaHumano: true,
    evidencia: [
      archivo("src/content/apoyo.ts", "Meta (hoy sin publicar) y reglas del libro"),
      archivo("data/fondos.csv", "Libro de fondos (solo encabezado)"),
      archivo("src/app/(public)/apoyar/page.tsx", "Página que ya soporta la meta"),
      archivo("docs/patrocinio-perfil-sponsors.md", "Perfil de Sponsors"),
    ],
    costoMensualCentavos: null,
    costoFuentes: [],
    notaCosto:
      "No verificado como total: depende de qué planes elija el dueño. Las líneas individuales están en la tabla de la sección «Meta», con su fuente y su fecha.",
  },
  {
    id: "entorno-seguro",
    titulo: "Entorno de piloto: plan de hosting sin riesgo de pausa y datos protegidos",
    descripcion:
      "Pasar a un plan de hosting apto para recibir patrocinios y cerrar la lista técnica y contractual: claves de cifrado en el entorno, primera purga real de datos y acuerdo con el proveedor de IA (o dejar la IA apagada).",
    queFinancia:
      "El plan Pro de Vercel. Según lo que sabemos (sin confirmar), el plan gratuito puede pausarse al pasar sus topes y sus términos son de uso no comercial; si recibir patrocinios cuenta como comercial es una interpretación no verificada.",
    estado: "en-curso",
    necesitaHumano: true,
    evidencia: [
      archivo("src/core/privacy/cifrado.ts", "Cifrado de datos ya escrito"),
      archivo("src/content/estado-piloto.ts", "Lista de pendientes del piloto"),
      archivo("docs/DEPLOY.md", "Despliegue (aún no hecho)"),
      archivo("vercel.json", "Tarea programada de purga"),
    ],
    costoMensualCentavos: 2000,
    costoFuentes: ["https://vercel.com/pricing"],
    notaCosto:
      "Precio de lista del plan Pro leído en la página del proveedor; el uso extra se cobra aparte. Los costos de la base de datos (va en la tabla de costos) y del proveedor de IA (no consultado) no están incluidos aquí.",
  },
  {
    id: "mapa-con-clave",
    titulo: "Mapa con proveedor propio que aguante tráfico",
    descripcion:
      "Cambiar el servidor comunitario de mapas, que no admite uso sostenido, por un proveedor con clave propia y uso comercial permitido.",
    queFinancia:
      "El plan de teselas de Stadia Starter, con MapTiler Flex como alternativa más cara. Puede ser innecesario si el tráfico se mantiene bajo; no se sabe cuántas peticiones genera una sesión.",
    estado: "en-curso",
    necesitaHumano: true,
    evidencia: [
      archivo("src/components/mapa/tiles.ts", "Proveedor configurable por entorno"),
      archivo("e2e/publico/mapa.spec.ts", "Prueba con teselas caídas"),
      archivo("src/app/(public)/mapa/page.tsx", "Página del mapa"),
    ],
    costoMensualCentavos: 2000,
    costoFuentes: ["https://stadiamaps.com/pricing/", "https://www.maptiler.com/cloud/pricing/"],
    notaCosto:
      "Precio de lista del plan leído en las páginas de los proveedores. No verificado cuántas peticiones consume una sesión ni si hará falta pagar.",
  },
  {
    id: "revision-legal",
    titulo: "Revisión legal de privacidad y decisión sobre la entidad",
    descripcion:
      "Que un abogado colombiano de protección de datos revise la política de privacidad y los términos, y que el dueño decida si sigue como persona natural o crea una entidad. Hoy no existen las páginas de privacidad ni de términos.",
    queFinancia:
      "Tiempo de un abogado. El dinero paga la hora, pero la opinión y la firma no se compran y deben ser independientes del apoyo.",
    estado: "falta-persona",
    necesitaHumano: true,
    evidencia: [
      archivo("docs/investigacion-2026-12/06-legal-privacidad.md", "Investigación legal (no es asesoría)"),
      archivo("docs/DEUDA.md", "Deuda: consentimiento sin versión del texto"),
      archivo("src/content/estado-piloto.ts", "Pendientes del piloto"),
    ],
    costoMensualCentavos: null,
    costoFuentes: [],
    notaCosto: "No verificado: no se cotizaron honorarios ni el costo de constituir una entidad. No publicamos ninguna cifra.",
  },
  {
    id: "revision-expertos",
    titulo: "Revisión de los textos de persona atrapada y de las guías por amenaza",
    descripcion:
      "Que un médico o paramédico y un rescatista revisen los textos hoy marcados como provisionales, para poder quitar esa etiqueta. Cada firma queda atada al texto exacto que revisaron.",
    queFinancia:
      "Posible tiempo de los revisores, si no lo hacen sin cobrar. El mecanismo de firmas ya existe y está probado; falta la persona.",
    estado: "falta-persona",
    necesitaHumano: true,
    evidencia: [
      archivo("src/content/guias/revisiones.ts", "Registro de revisiones (vacío)"),
      archivo("src/content/guias/CHANGELOG-GUIAS.md", "Historial de las guías"),
      archivo("src/content/atrapado/tarjeta-5-lineas.ts", "Tarjeta corta para persona atrapada"),
    ],
    costoMensualCentavos: null,
    costoFuentes: [],
    notaCosto: "No verificado: no hay tarifa ni se sabe si lo harían sin cobrar.",
  },
  {
    id: "piloto-real",
    titulo: "Primer piloto con una organización real",
    descripcion:
      "Probar el panel con personas de una organización de ayuda real y medir qué pasa. Es lo único que permitiría hablar de resultados. Depende de los hitos anteriores.",
    queFinancia:
      "Poco o nada directamente: el dinero no compra convenios. Cubre la infraestructura y las revisiones que el piloto exige.",
    estado: "no-existe",
    necesitaHumano: true,
    evidencia: [
      archivo("README.md", "Sección «No existe todavía»"),
      archivo("src/content/hoja-de-ruta.ts", "Hoja de ruta: aliados reales"),
      carpeta("src/app/panel", "Panel que funciona con datos de ejemplo"),
      carpeta("src/core/matching", "Emparejamiento (con datos de ejemplo)"),
    ],
    costoMensualCentavos: null,
    costoFuentes: [],
    notaCosto: "No es un costo en dólares: son convenios y confianza. Sin cifra.",
  },
];

/** Enlace público a la evidencia de un hito (archivo o carpeta en GitHub). */
export function urlDeEvidencia(e: EvidenciaHito): string {
  return e.tipo === "carpeta" ? `${URL_REPOSITORIO}/tree/HEAD/${e.ruta}` : urlEnRepo(e.ruta);
}

/* ------------------------------------------------------------------------------------------
 * Textos (sin números ni fechas: ver cabecera)
 * ---------------------------------------------------------------------------------------- */

export const ETIQUETA_ESTADO: Record<EstadoHito, { corta: string; explicacion: string }> = {
  "en-curso": {
    corta: "En curso",
    explicacion: "Hay código o investigación en el repositorio. No significa que se trabaje en esto cada semana.",
  },
  "falta-persona": {
    corta: "Hay investigación, falta la persona",
    explicacion: "Hay material o herramientas en el repositorio, pero nadie está haciendo la revisión: falta quien la haga.",
  },
  "no-existe": {
    corta: "Aún no existe",
    explicacion: "Todavía no hay nada hecho: depende de los hitos anteriores y de personas ajenas al código.",
  },
};

export const TEXTOS_RENDICION = {
  tituloSeccion: "Qué logra tu apoyo",
  introSeccion:
    "Hoy Puente es un proyecto completo sin datos reales, todavía no un piloto. Todavía no lo usa ninguna organización ni ninguna persona afectada. Tu apoyo no paga resultados con víctimas: paga lo que hay que tener listo antes de un piloto, y lo contamos aquí con lo que sí existe y lo que no.",
  avisoHonestidad:
    "Lo que hay hoy: el código es público, tiene pruebas automáticas y funciona con datos de ejemplo. Lo que no hay: ningún convenio con organizaciones, ningún experto que haya revisado los textos de orientación, ninguna revisión legal. Cada cosa pendiente aparece abajo con ese nombre. No prometemos plazos ni resultados, y no sabemos todavía cuántas personas apoyarán.",
  tituloHitos: "Lo que falta, por orden",
  necesitaHumano: "Necesita trabajo humano que el dinero no reemplaza.",
  queFinanciaEtiqueta: "Qué financia",
  costoNoVerificado: "Costo: no verificado",
  costoEstimadoEtiqueta: "Costo estimado al mes",
  salvedadEtiqueta: "Lo que no sabemos",
  rotuloVerificado: "Precio de lista verificado",
  rotuloEstimado: "Estimado",
  fuentePrecio: "Fuente del precio",
  fuenteContexto: "Contexto (no es un precio)",
  verEnlaceApoyar: "Ver cómo apoyar",
  destinosIntro:
    "Estos son los destinos previstos, en orden de importancia. No todos tienen un hito propio todavía; los que están más definidos aparecen en",
  evidenciaEtiqueta: "Dónde verlo en el código",
  tituloCostos: "De dónde sale esta cifra",
  metaSinPublicar:
    "Todavía no publicamos una meta. Abajo está el cálculo del costo estimado de infraestructura, con sus fuentes; la meta se publicará cuando quien lleva el proyecto la apruebe.",
  metaExplicacion:
    "Según lo que sabemos, Puente corre hoy en planes gratuitos, pero no verificamos el plan de cada proveedor. Este costo estimado es lo que costaría operar con garantías: hosting sin riesgo de pausa, una base de datos y un mapa que admiten uso comercial, y un dominio propio. Cada línea dice si su precio de lista se leyó en la página del proveedor o si sigue estimado; ninguna es una medición de Puente. No incluye la comisión de GitHub, impuestos, WhatsApp, abogado ni revisión de expertos. La barra compara los ingresos del libro de este mes con ese costo; no es un sueldo.",
  sinIngresos: "Aún sin ingresos registrados este mes.",
  sinMovimientos: "Última actualización: sin movimientos registrados todavía.",
  tituloExperto: "Si eres experto",
  experto:
    "Si eres médico, rescatista, abogado o desarrolladora y quieres revisar o mejorar algo, el código es público y la guía para contribuir explica cómo empezar. No tienes que dar dinero.",
  codigo: "Código del proyecto",
  contribuir: "Cómo contribuir",
  pieDeCuentasInicio: "Las cifras de costo salen del diseño del proyecto, hecho el",
  pieDeCuentasFin:
    "a partir de páginas de precios de proveedores y de fuentes del sector. Todavía no hay constancia de que alguien haya abierto esas páginas para confirmarlas, así que todas se marcan como estimadas y no son mediciones de Puente. Cada ingreso y cada gasto se anota en el libro de fondos público, que puedes revisar.",
  pieDeCuentasConfirmadas:
    "Las líneas marcadas como precio de lista verificado se confirmaron abriendo la página del proveedor, en la fecha que muestra cada una; las estimadas salen del diseño del proyecto. Ninguna cifra es una medición de Puente. Cada ingreso y cada gasto se anota en el libro de fondos público, que puedes revisar.",
} as const;

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** "2026-12-17" -> "17 de diciembre de 2026". */
export function fechaLarga(iso: string): string {
  const [anio, mes, dia] = iso.split("-").map(Number);
  return `${dia} de ${MESES[mes - 1]} de ${anio}`;
}

/**
 * Pie del libro. Mientras ninguna línea tenga `fechaVerificacion`, afirma que nada se confirmó; en
 * cuanto alguien verifique una, cambia solo a la variante que lo reconoce (así el pie no miente).
 */
export function pieDeCuentas(lineas: readonly LineaDeCosto[] = LINEAS_DE_COSTO): string {
  if (lineas.some((l) => l.fechaVerificacion !== null)) return TEXTOS_RENDICION.pieDeCuentasConfirmadas;
  return `${TEXTOS_RENDICION.pieDeCuentasInicio} ${fechaLarga(FECHA_DISENO_COSTOS)}, ${TEXTOS_RENDICION.pieDeCuentasFin}`;
}

/** Cada texto fijo de la sección, para que los tests barran todos con la misma lista. */
export function textosFijosDeRendicion(): string[] {
  const hitos = HITOS.flatMap((h) => [
    h.titulo,
    h.descripcion,
    h.queFinancia,
    h.notaCosto,
    ...h.evidencia.map((e) => e.etiqueta),
  ]);
  const estados = Object.values(ETIQUETA_ESTADO).flatMap((e) => [e.corta, e.explicacion]);
  return [...Object.values(TEXTOS_RENDICION), ...hitos, ...estados];
}
