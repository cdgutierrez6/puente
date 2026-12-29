/**
 * Métricas HONESTAS de Puente (se publican en /transparencia). Fuente única de la página y de sus pruebas.
 *
 * Reglas (las vigila `transparencia/__tests__`):
 * 1. Tres estados: "medido" (hay un número o resultado, con fuente y fecha), "no-medido"
 *    (la función existe pero nadie la ha medido todavía) y "no-existe" (la función aún no existe,
 *    así que no hay nada que medir). "No medido todavía" es una respuesta válida y preferible a
 *    un número sin respaldo.
 * 2. Ningún número sin fuente: una métrica "medida" lleva la ruta de un archivo del repositorio
 *    donde se puede comprobar, y la fecha de la medición. La prueba comprueba que la ruta existe.
 * 3. Todo dato se rotula como "real" o "ejemplo". Hoy ninguno es de personas reales, porque la
 *    versión pública es una demostración.
 * 4. Nada de estas cifras sale de la base de datos: así la página es idéntica en demo y en
 *    producción y no puede filtrar datos de nadie. Cuando exista atención real, las cifras
 *    en vivo entrarán como una fuente nueva, con su propia prueba.
 */

export type NaturalezaDato = "real" | "ejemplo";

interface Base {
  id: string;
  etiqueta: string;
  /** Qué pregunta responde, en palabras de quien no es técnica. */
  pregunta: string;
}

export interface MetricaMedida extends Base {
  estado: "medido";
  /** Resultado tal como se midió, con su contexto. */
  valor: string;
  naturaleza: NaturalezaDato;
  /** Ruta del repositorio donde se comprueba. */
  fuente: string;
  /** Fecha de la medición, AAAA-MM-DD. */
  fecha: string;
  /** Límite de lo medido: qué NO demuestra esta cifra. */
  limite: string;
}

export interface MetricaNoMedida extends Base {
  estado: "no-medido" | "no-existe";
  /** Por qué no hay cifra, sin adornos. */
  motivo: string;
  /** Ruta del repositorio que respalda ese motivo. */
  fuente: string;
}

export type Metrica = MetricaMedida | MetricaNoMedida;

export const ETIQUETA_ESTADO_METRICA: Record<Metrica["estado"], string> = {
  medido: "Medido",
  "no-medido": "No medido todavía",
  "no-existe": "La función no existe todavía",
};

export const METRICAS: readonly Metrica[] = [
  {
    id: "casos-reales",
    etiqueta: "Casos de personas reales",
    pregunta: "¿Cuántas personas reales han pedido ayuda por Puente?",
    estado: "no-existe",
    motivo:
      "Ninguna. El sitio público funciona sin datos reales: los casos son ficticios y no atiende emergencias. Hasta que exista un piloto con personas de turno, esta cifra no puede tener un valor.",
    fuente: "src/content/estado-piloto.ts",
  },
  {
    id: "primera-respuesta",
    etiqueta: "Tiempo hasta la primera respuesta",
    pregunta: "¿Cuánto tarda una persona de Puente en responder a una solicitud?",
    estado: "no-medido",
    motivo:
      "No se ha hecho ningún simulacro con personas de turno, así que no hay un tiempo medido y no publicamos uno estimado.",
    fuente: "docs/investigacion-2026-12/20-plan-maestro.md",
  },
  {
    id: "compromiso-de-tiempo",
    etiqueta: "Compromiso de tiempo de respuesta",
    pregunta: "¿Puente se compromete a responder en un plazo?",
    estado: "no-existe",
    motivo:
      "No hay un compromiso de tiempo vigente. Puente no es un servicio de emergencias y no promete tiempos de llegada. Se publicará uno solo después de medirlo en un simulacro.",
    fuente: "README.md",
  },
  {
    id: "alertas-sos-sin-atender",
    etiqueta: "Alertas de SOS sin atender",
    pregunta: "¿Cuántas alertas de SOS entraron y nadie atendió?",
    estado: "no-existe",
    motivo:
      "Existe la pantalla /sos (nivel 0: llamar al número local, compartir con una persona de confianza), pero no envía nada a Puente y nadie atiende alertas. Cuando exista atención humana, esta página mostrará cuántas alertas entraron sin atención: ocultarlo sería engañar a quien confía en el servicio.",
    fuente: "docs/adr/0003-sos-puerta-de-entrada.md",
  },
  {
    id: "pruebas-de-campo",
    etiqueta: "Pruebas de campo",
    pregunta: "¿Se ha probado Puente con personas reales en una situación de simulacro?",
    estado: "no-medido",
    motivo: "Ninguna todavía. Tampoco se ha probado la interfaz con personas usuarias; está en la lista de pendientes.",
    fuente: "docs/investigacion-2026-12/20-plan-maestro.md",
  },
  {
    id: "pruebas-automaticas",
    etiqueta: "Pruebas automáticas del código",
    pregunta: "¿Pasan las pruebas automáticas del código?",
    estado: "medido",
    valor: "Las pruebas unitarias pasaron al cierre de la primera ronda de trabajo de la versión 2.",
    naturaleza: "real",
    fuente: "docs/investigacion-2026-12/30-ronda-1-estado.md",
    fecha: "2026-12-15",
    limite:
      "Son pruebas del código, no de personas. Las pruebas de extremo a extremo y las que usan base de datos no se ejecutaron en esa corrida, y el flujo automático de GitHub todavía no se ha ejecutado con estos cambios.",
  },
  {
    id: "rendimiento-portada",
    etiqueta: "Velocidad y accesibilidad de la portada",
    pregunta: "¿Carga rápido y es accesible la página de inicio?",
    estado: "medido",
    valor:
      "Lighthouse dio 100 de 100 en rendimiento y en accesibilidad para la portada de la versión 1, simulando un celular con conexión lenta.",
    naturaleza: "ejemplo",
    fuente: "docs/investigacion-2026-12/baseline/lighthouse.md",
    fecha: "2026-12-15",
    limite:
      "Se midió en un servidor local, sin red real ni despliegue público, y solo la portada. El mapa no tiene una medición válida porque la base de datos no estaba disponible. En una conexión real el resultado será peor.",
  },
  {
    id: "fondos",
    etiqueta: "Fondos recibidos y su destino",
    pregunta: "¿Cuánto dinero ha recibido el proyecto y en qué se gasta?",
    estado: "no-existe",
    motivo:
      "Todavía no hay un libro de fondos publicado. Cuando exista, será un archivo versionado en el repositorio y se enlazará desde aquí. Apoyar el software no es donar a las personas damnificadas.",
    fuente: "docs/investigacion-2026-12/20-plan-maestro.md",
  },
];
