/**
 * Contenido de /para-empresas: ÚNICA fuente de los textos y datos de la página (la página solo
 * pinta lo que hay aquí). Pensado para que una persona de una empresa u organización evalúe
 * Puente sin hablar con nadie.
 *
 * Reglas que esta página NO puede romper (las comprueba src/content/__tests__/empresas.test.ts):
 *  - Nada de logos, nombres de clientes ni testimonios: hoy no existen, y mostrarlos sería mentir.
 *    Los sectores son HIPÓTESIS por validar y así se rotulan.
 *  - Cero cifras inventadas: lo único numérico son los minutos de la guía (suman 60) y datos que
 *    se calculan desde otros archivos del repo (p. ej. PUNTOS_PILOTO).
 *  - El patrocinio no compra acceso a casos ni influencia sobre la atención.
 *  - Sin promesas de rescate, tiempos ni "ayuda en camino".
 */
import { URL_REPOSITORIO, urlEnRepo } from "./enlaces-proyecto";

/** Repositorio público: una sola fuente en enlaces-proyecto.ts (se reexporta para no romper imports). */
export { URL_REPOSITORIO };
const enRepo = urlEnRepo;

/* ------------------------------------------------------------------------------------------
 * Encabezado y aclaraciones de entrada
 * ---------------------------------------------------------------------------------------- */

export const ENCABEZADO = {
  titulo: "Prueba Puente en tu organización",
  /** Respuesta directa en la primera pantalla: qué es y qué puedes hacer ahora. */
  bajada:
    "Puente es un proyecto de código abierto para coordinar ayuda después de un desastre. Puedes probarlo hoy, sin pedir permiso y sin datos reales, en menos de una hora.",
} as const;

/** "Qué es y qué no es": va arriba para que nadie se lleve una idea equivocada. */
export const QUE_NO_ES: readonly string[] = [
  "Puente no atiende emergencias ni reemplaza al 123 ni a ninguna línea de emergencias. Si hay peligro, llama primero.",
  "Es un proyecto completo sin datos reales: los casos que ves son ficticios y no se reciben datos de personas reales.",
  "No vendemos datos y no los usaremos para otro fin distinto a coordinar la ayuda.",
  "No tenemos clientes, aliados ni casos de éxito que mostrar todavía. Si algún día los hay, aparecerán solo con su permiso por escrito.",
];

/* ------------------------------------------------------------------------------------------
 * "Evalúa en 1 hora"
 * ---------------------------------------------------------------------------------------- */

export type DestinoPaso =
  | { tipo: "interno"; ruta: string; soloDemo?: boolean }
  | { tipo: "externo"; url: string };

export interface PasoEvaluacion {
  id: string;
  minutos: number;
  titulo: string;
  detalle: string;
  /** Texto del enlace del paso. */
  accion: string;
  destino: DestinoPaso;
}

/** Cada paso con su tiempo. La suma debe ser exactamente 60 (lo comprueba un test). */
export const PASOS_EVALUACION: readonly PasoEvaluacion[] = [
  {
    id: "recorrer-demo",
    minutos: 5,
    titulo: "Recorre el proyecto",
    detalle: "Mira cómo una persona pide ayuda y cómo se ve el mapa. Todo es de ejemplo.",
    accion: "Abrir el recorrido",
    destino: { tipo: "interno", ruta: "/demo", soloDemo: true },
  },
  {
    id: "panel-ejemplo",
    minutos: 10,
    titulo: "Entra al panel de coordinación",
    detalle: "Tómate un caso de ejemplo y revisa cómo se coordina. Los datos se reinician; no hay personas reales.",
    accion: "Entrar al panel de ejemplo",
    destino: { tipo: "interno", ruta: "/demo/panel", soloDemo: true },
  },
  {
    id: "seguridad",
    minutos: 15,
    titulo: "Revisa seguridad y privacidad",
    detalle: "Lee qué falta antes de recibir casos reales y cómo se reporta una falla de seguridad.",
    accion: "Ver privacidad y confianza",
    destino: { tipo: "interno", ruta: "/confianza#estado-del-piloto" },
  },
  {
    id: "desplegar",
    minutos: 20,
    titulo: "Despliega tu propia copia",
    detalle:
      "Elige: la guía de un clic (Vercel y Neon) o tu propio servidor con Docker. Las guías están escritas, pero nadie ha confirmado todavía el recorrido completo; si lo haces, cuéntanos qué falló.",
    accion: "Abrir la guía de despliegue",
    destino: { tipo: "externo", url: enRepo("docs/DEPLOY-EN-UN-CLIC.md") },
  },
  {
    id: "preguntas",
    minutos: 10,
    titulo: "Anota tus preguntas",
    detalle: "Con lo visto, escribe lo que te falta para decidir. Nos las puedes mandar por el canal de contacto.",
    accion: "Ir al contacto",
    destino: { tipo: "interno", ruta: "/para-empresas#contacto" },
  },
];

export const MINUTOS_EVALUACION = PASOS_EVALUACION.reduce((suma, p) => suma + p.minutos, 0);

/* ------------------------------------------------------------------------------------------
 * Tres formas de probar. El estado se dice tal cual: "verificado" solo si alguien lo corrió.
 * ---------------------------------------------------------------------------------------- */

export type EstadoCamino = "disponible" | "guia-sin-verificar";

export interface CaminoPrueba {
  id: string;
  titulo: string;
  paraQuien: string;
  detalle: string;
  estado: EstadoCamino;
  enlace: { texto: string; destino: DestinoPaso };
}

export const ETIQUETA_ESTADO_CAMINO: Record<EstadoCamino, string> = {
  disponible: "Disponible",
  "guia-sin-verificar": "Guía escrita, sin verificar de punta a punta",
};

export const CAMINOS_PRUEBA: readonly CaminoPrueba[] = [
  {
    id: "demo",
    titulo: "Sitio público sin datos reales",
    paraQuien: "Para ver el producto en un minuto, desde el celular o el computador.",
    detalle: "Datos de ejemplo, sin registro y sin instalar nada.",
    estado: "disponible",
    enlace: { texto: "Recorrer el proyecto", destino: { tipo: "interno", ruta: "/demo", soloDemo: true } },
  },
  {
    id: "sandbox",
    titulo: "Entorno de prueba propio",
    paraQuien: "Para que tu equipo técnico lo pruebe aislado, con datos de ejemplo y que se borra solo.",
    detalle: "Se levanta con un comando en una máquina con Docker y se destruye con otro. No es para datos reales.",
    estado: "guia-sin-verificar",
    enlace: { texto: "Leer la guía del entorno de prueba", destino: { tipo: "externo", url: enRepo("docs/SANDBOX.md") } },
  },
  {
    id: "autoalojar",
    titulo: "Instalarlo en tu propio servidor",
    paraQuien: "Para organizaciones que quieren operar su copia y controlar dónde viven los datos.",
    detalle: "Con Docker Compose o con la guía de un clic. Código abierto con licencia AGPL-3.0: puedes usarlo en tu organización; si lo modificas y lo ofreces como servicio por red, debes publicar tus cambios.",
    estado: "guia-sin-verificar",
    enlace: { texto: "Leer la guía de instalación", destino: { tipo: "externo", url: enRepo("docs/AUTOALOJAMIENTO.md") } },
  },
];

/* ------------------------------------------------------------------------------------------
 * Casos por sector: HIPÓTESIS, no clientes.
 * ---------------------------------------------------------------------------------------- */

/**
 * `estado` solo admite "hipotesis". Si algún día un sector se valida con una organización real,
 * cambiar este tipo es una decisión consciente (y de contenido nuevo, con permiso escrito), no
 * un ajuste de texto: por eso el tipo lo impide hoy.
 */
export interface CasoSector {
  id: string;
  sector: string;
  estado: "hipotesis";
  /** Qué problema creemos que tiene este sector. */
  problemaSupuesto: string;
  /** Para qué creemos que serviría Puente. */
  usoSupuesto: string;
  /** Qué tendríamos que oír o ver para descartar la hipótesis. */
  paraDescartarla: string;
}

export const ROTULO_HIPOTESIS = "Hipótesis por validar";

export const AVISO_HIPOTESIS =
  "Estos sectores son hipótesis nuestras, no clientes. No hay ninguna organización usando Puente hoy. Si trabajas en uno de ellos y esto no te suena real, queremos saberlo.";

export const CASOS_SECTOR: readonly CasoSector[] = [
  {
    id: "municipios",
    sector: "Municipios y oficinas de gestión del riesgo",
    estado: "hipotesis",
    problemaSupuesto: "Tras un evento llegan pedidos de ayuda por muchos canales y se pierden o se duplican.",
    usoSupuesto: "Un solo lugar donde ordenar los pedidos y repartirlos a quien puede atenderlos.",
    paraDescartarla: "Que ya tengan un sistema propio que funcione, o que no puedan usar herramientas externas.",
  },
  {
    id: "ong",
    sector: "Organizaciones sociales y voluntariado",
    estado: "hipotesis",
    problemaSupuesto: "Hay voluntarios con ganas de ayudar y sin forma de saber dónde hace falta.",
    usoSupuesto: "Que voluntarios verificados tomen casos y coordinen sin compartir su teléfono personal.",
    paraDescartarla: "Que su coordinación ya vaya bien por grupos de mensajería y no vean ganancia en cambiar.",
  },
  {
    id: "aseguradoras",
    sector: "Aseguradoras y empresas de asistencia",
    estado: "hipotesis",
    problemaSupuesto: "Después de un evento masivo, atender a tantos asegurados a la vez desborda a los equipos.",
    usoSupuesto: "Ordenar las solicitudes de asistencia por zona y por urgencia, como apoyo al equipo humano.",
    paraDescartarla: "Que sus normas internas o su regulación impidan usar un sistema abierto de terceros.",
  },
  {
    id: "empresas-voluntariado",
    sector: "Empresas con programas de voluntariado",
    estado: "hipotesis",
    problemaSupuesto: "Quieren que sus empleados ayuden en una emergencia, pero no saben cómo hacerlo de forma útil.",
    usoSupuesto: "Un canal ordenado para que sus equipos se sumen a una coordinación que ya existe.",
    paraDescartarla: "Que prefieran donar dinero a una entidad conocida antes que organizar personas.",
  },
  {
    id: "universidades",
    sector: "Universidades y grupos de investigación",
    estado: "hipotesis",
    problemaSupuesto: "Estudian respuesta a desastres, pero les faltan herramientas abiertas para practicar y medir.",
    usoSupuesto: "Una base abierta para simulacros, clases y proyectos de investigación con datos de ejemplo.",
    paraDescartarla: "Que el código no sea lo bastante claro o estable como para usarlo en clase.",
  },
];

/* ------------------------------------------------------------------------------------------
 * Seguridad y privacidad
 * ---------------------------------------------------------------------------------------- */

export const SEGURIDAD = {
  introduccion:
    "Puente maneja datos de personas en una emergencia, así que publicamos el estado real, incluido lo que falta. No hay certificaciones ni auditorías externas que mostrar.",
  /** Aclaración honesta sobre la capacidad de respuesta del proyecto. */
  capacidad:
    "El proyecto tiene una sola persona a cargo y no tiene equipo de guardia. Los reportes de seguridad se tratan en privado, sin plazo asegurado.",
  enlaces: [
    { texto: "Qué falta antes de recibir casos reales", destino: { tipo: "interno", ruta: "/confianza#estado-del-piloto" } },
    { texto: "Cómo reportar una falla de seguridad (SECURITY.md)", destino: { tipo: "externo", url: enRepo("SECURITY.md") } },
    { texto: "Cómo contribuir (CONTRIBUTING.md)", destino: { tipo: "externo", url: enRepo("CONTRIBUTING.md") } },
    { texto: "Licencia AGPL-3.0", destino: { tipo: "externo", url: enRepo("LICENSE") } },
  ],
} as const;

/* ------------------------------------------------------------------------------------------
 * Apoyo de empresas
 * ---------------------------------------------------------------------------------------- */

/**
 * Texto EXPLÍCITO (criterio de aceptación de T2.3). Un test exige que exista y que diga las tres
 * cosas: no da acceso a casos, no da influencia sobre la atención, no compra datos.
 */
export const APOYO_NO_DA_ACCESO =
  "El patrocinio no da acceso a casos ni a datos de personas, no cambia a quién se atiende primero y no da voz en cómo se coordina una emergencia. Apoya el código de Puente, no una atención especial.";

export const APOYO_EMPRESAS = {
  introduccion:
    "Si tu empresa quiere ayudar a que el proyecto siga existiendo, puede patrocinar su desarrollo. Los montos y cómo se usa el dinero están en la página de apoyo.",
  enlace: { texto: "Ver cómo apoyar el código", ruta: "/apoyar" },
  /** Cosas que sí se pueden hacer sin pagar: valen igual para una empresa. */
  sinDinero: [
    "Probar Puente y contarnos qué falló o qué falta.",
    "Revisar el código o la seguridad y reportar lo que encuentres.",
    "Presentarnos a una organización que pueda validar o descartar una hipótesis de arriba.",
  ],
} as const;

/* ------------------------------------------------------------------------------------------
 * Contacto
 * ---------------------------------------------------------------------------------------- */

/**
 * Canal PROVISIONAL (decisión D9 pendiente de Cristian: correo propio o formulario). Mientras
 * tanto se usa el espacio público de problemas del repositorio: existe, no pide datos de pago
 * y no obliga a publicar un teléfono. Por ser público, el aviso pide no escribir datos personales.
 */
export const CONTACTO = {
  titulo: "Hablar con nosotros",
  texto:
    "Por ahora la forma de escribirnos es abrir un tema en GitHub. Es público: cuéntanos qué quieres probar sin incluir datos personales ni información confidencial de tu organización.",
  enlace: { texto: "Abrir un tema en GitHub", url: `${URL_REPOSITORIO}/issues/new` },
  provisional: "Este canal es provisional. Cuando haya un correo propio, se cambiará aquí.",
  /** Solo se muestra mientras `CONTACTO_PRIVADO` (participar.ts) siga vacío. */
  sinCanalPrivado:
    "Todavía no tenemos un canal privado para conversaciones de organizaciones (ni correo ni formulario). Si lo que quieres contar no puede ser público, no lo escribas todavía.",
  tituloComoEscribir: "Cómo escribirnos hoy",
  comoEscribir: [
    "Necesitas una cuenta de GitHub, que es gratuita.",
    "Abre un tema y cuenta qué tipo de organización son y qué quieren probar.",
    "No pongas nombres de personas, teléfonos, correos ni datos internos: cualquiera puede leerlo.",
  ],
  tituloOtrasVias: "Otras vías que ya existen",
  otrasVias: [
    { texto: "Ver los temas ya abiertos, por si tu pregunta ya está", destino: { tipo: "externo", url: `${URL_REPOSITORIO}/issues` } },
    {
      texto: "Reportar en privado una falla de seguridad (solo para seguridad)",
      destino: { tipo: "externo", url: `${URL_REPOSITORIO}/security/advisories/new` },
    },
    { texto: "Apoyar el código sin escribir a nadie", destino: { tipo: "interno", ruta: "/apoyar" } },
  ] satisfies { texto: string; destino: DestinoPaso }[],
} as const;

/** Enlaces del cierre de la página. */
export const ENLACES_CIERRE = {
  codigo: { texto: "Ver el código", url: URL_REPOSITORIO },
  pruebas: { texto: "Ver las pruebas automáticas", url: `${URL_REPOSITORIO}/actions` },
} as const;

/* ------------------------------------------------------------------------------------------
 * Texto plano para pruebas y revisiones
 * ---------------------------------------------------------------------------------------- */

/** Todo el texto que la página muestra desde este archivo, en una lista (lo usan los tests). */
export function textosDeLaPagina(): string[] {
  return [
    ENCABEZADO.titulo,
    ENCABEZADO.bajada,
    ...QUE_NO_ES,
    ...PASOS_EVALUACION.flatMap((p) => [p.titulo, p.detalle, p.accion]),
    ...CAMINOS_PRUEBA.flatMap((c) => [c.titulo, c.paraQuien, c.detalle, c.enlace.texto]),
    AVISO_HIPOTESIS,
    ...CASOS_SECTOR.flatMap((c) => [c.sector, c.problemaSupuesto, c.usoSupuesto, c.paraDescartarla]),
    SEGURIDAD.introduccion,
    SEGURIDAD.capacidad,
    ...SEGURIDAD.enlaces.map((e) => e.texto),
    APOYO_NO_DA_ACCESO,
    APOYO_EMPRESAS.introduccion,
    ...APOYO_EMPRESAS.sinDinero,
    CONTACTO.texto,
    CONTACTO.provisional,
    CONTACTO.sinCanalPrivado,
    ...CONTACTO.comoEscribir,
    ...CONTACTO.otrasVias.map((v) => v.texto),
  ];
}
