/**
 * Línea de estado del caso para la víctima: Recibido → Revisado → Tomado → Resuelto.
 * Se deriva SOLO de datos que el servidor ya tiene; no se inventa progreso:
 *  - Recibido: siempre (el enlace existe porque el caso se recibió).
 *  - Revisado: un coordinador verificó el caso (estadoVerificacion = VERIFICADO).
 *  - Tomado: alguna organización abrió una conversación con la persona.
 *  - Resuelto: hoy NINGUNA señal del caso lo indica de forma fiable (un hilo cerrado puede ser un
 *    consentimiento retirado o una expiración, no una resolución). Solo se marca si quien llama
 *    pasa `resuelto: true` explícitamente cuando exista esa señal en el core.
 */
export type PasoEstado = "RECIBIDO" | "REVISADO" | "TOMADO" | "RESUELTO";

export interface EntradaLineaEstado {
  estadoVerificacion: string;
  cantidadHilos: number;
  resuelto?: boolean;
  /** Sin datos reales: las frases no pueden sonar a que hay un equipo detrás. */
  ficticio?: boolean;
}

export interface PasoVista {
  id: PasoEstado;
  etiqueta: string;
  /** Una frase para el lector de pantalla y para quien necesita saber qué significa el paso. */
  descripcion: string;
  alcanzado: boolean;
}

const DESCRIPCION_FICTICIA: Record<PasoEstado, string> = {
  RECIBIDO: "Solicitud ficticia registrada.",
  REVISADO: "Se marcó como verificado en el panel de ejemplo.",
  TOMADO: "Se tomó desde el panel de ejemplo.",
  RESUELTO: "Caso ficticio marcado como resuelto.",
};

export function lineaDeEstado(e: EntradaLineaEstado): PasoVista[] {
  const pasos = pasosReales(e);
  return e.ficticio ? pasos.map((p) => ({ ...p, descripcion: DESCRIPCION_FICTICIA[p.id] })) : pasos;
}

function pasosReales(e: EntradaLineaEstado): PasoVista[] {
  return [
    { id: "RECIBIDO", etiqueta: "Recibido", descripcion: "Tu solicitud llegó a Puente.", alcanzado: true },
    {
      id: "REVISADO",
      etiqueta: "Revisado",
      descripcion: "Un coordinador revisó tu caso.",
      alcanzado: e.estadoVerificacion === "VERIFICADO",
    },
    {
      id: "TOMADO",
      etiqueta: "Tomado",
      descripcion: "Una organización tomó tu caso.",
      alcanzado: e.cantidadHilos > 0,
    },
    { id: "RESUELTO", etiqueta: "Resuelto", descripcion: "Tu caso quedó resuelto.", alcanzado: e.resuelto === true },
  ];
}
