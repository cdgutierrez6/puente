/**
 * Prepara, en el SERVIDOR, todo lo que la pantalla A1 muestra según "¿dónde estás?".
 *
 * PORQUÉ aquí y no en el componente: el componente del navegador solo elige una vista ya
 * resuelta. Así (a) el registro de consejos no viaja al navegador, (b) la regla "no se muestra
 * nada que no haya pasado `resolverConsejos`" vive en un solo lugar probado, y (c) la selección
 * funciona sin red una vez cargada la página.
 */
import { ESCENARIOS, OPCIONES_VEHICULO, guiaDeEscenario, type Chip, type EscenarioId, type SubescenarioVehiculo } from "@/content/atrapado/chips";
import { CONSEJOS_ATRAPADO, FUENTES_ATRAPADO } from "@/content/guias/consejos/CO/atrapado";
import { RESPALDO_GLOBAL } from "@/content/emergencia/tipos";
import type { NumerosParaMostrar } from "@/content/emergencia";
import { REVISIONES } from "@/content/guias/revisiones";
import { rellenarPlaceholders, resolverConsejos, type ConsejoMostrable, type ContextoGuia, type DatosGuia } from "@/content/guias/resolver";
import { lineasDeTarjeta, ROTULO_TARJETA } from "@/content/atrapado/tarjeta-5-lineas";
import { TEXTO_LLAMAR_Y_DECIR_DONDE, TEXTO_SIN_GUIA_PARA_ESTE_LUGAR } from "./textos";

/**
 * Datos del modo atrapado para el resolver. Se pasan explícitos (en vez de depender de
 * `CONSEJOS_REGISTRADOS`) porque ese registro lo cablea otra tarea; cuando lo haga, esto sigue
 * valiendo: ambos salen del mismo archivo de consejos.
 */
export const DATOS_ATRAPADO: DatosGuia = { consejos: CONSEJOS_ATRAPADO, revisiones: REVISIONES, fuentes: FUENTES_ATRAPADO };

/** Claves de vista: "inicio" (nada elegido), un escenario, o "vehiculo/<sub>". */
export type ClaveVista = "inicio" | EscenarioId | `vehiculo/${SubescenarioVehiculo}`;

export interface VistaEscenario {
  /** ¿Se muestran las 5 líneas de "Haz esto ahora"? Si no, queda solo la de llamar. */
  mostrarTarjeta: boolean;
  /** Segunda pregunta (solo "En un vehículo", antes de responder). */
  pregunta: { texto: string; opciones: readonly Chip[] } | null;
  /** Consejos extra del escenario que SÍ pasaron la puerta (hoy: ninguno, todos son borrador). */
  consejos: string[];
  /** Cuando no hay nada que mostrar o el caso está bloqueado: solo llamar. Ya con el número resuelto. */
  soloLlamar: string | null;
}

export interface GuiaAtrapadoPreparada {
  /** Líneas de la tarjeta mínima (vacío si el lugar no tiene guía revisada). */
  lineasTarjeta: string[];
  rotuloTarjeta: string;
  /**
   * Lo único que queda bajo "Haz esto ahora" cuando la tarjeta no aplica. Ningún consejo de la guía de
   * sismos pasa a otro escenario sin firma (decisión pendiente de Cristian o de un experto).
   */
  lineaLlamar: string;
  /** Texto cuando no hay tarjeta para este lugar. */
  sinTarjeta: string;
  vistas: Record<ClaveVista, VistaEscenario>;
}

/** "123", o "112 o 911" si no hay certeza del número local (igual que hace el resolver). */
export function numeroParaTexto(numeros: NumerosParaMostrar): string {
  return numeros.estado === "sin-certeza" ? RESPALDO_GLOBAL.join(" o ") : numeros.registro.numeroPrincipal;
}

/** ¿La tarjeta mínima (escrita desde la guía de sismos) aplica a este escenario? */
export function tarjetaAplica(escenario: EscenarioId | null, vehiculo: SubescenarioVehiculo | null): boolean {
  if (escenario === null) return true;
  switch (escenario) {
    case "escombros":
    case "encerrado":
      return true;
    case "vehiculo":
      // Sin responder dónde está el vehículo no se sabe cuál aplica: mejor no mostrar ninguna.
      return vehiculo === "bajo-escombros";
    // Agua y lodo/nieve: la guía UNGRD es de sismos y estos casos tienen fuentes en conflicto o
    // sin guía oficial (juez 14, a.4). Se muestra solo "llama y comparte tu ubicación".
    case "agua":
    case "lodo-nieve":
      return false;
  }
}

const rellenar = (texto: string, numero: string) =>
  rellenarPlaceholders(texto, { NUMERO_EMERGENCIA: numero, ENTIDAD_SISMOLOGICA: null }) ?? texto;

/** Consejos mostrables por id, pidiéndolos al resolver una vez por amenaza. */
function mostrablesPorId(ids: readonly string[], ctx: ContextoGuia, datos: DatosGuia): Map<string, ConsejoMostrable> {
  const amenazas = new Set(datos.consejos.filter((c) => ids.includes(c.id)).map((c) => c.amenaza));
  const mapa = new Map<string, ConsejoMostrable>();
  for (const amenaza of amenazas) {
    const r = resolverConsejos(amenaza, "atrapado", ctx, datos);
    if (r.estado === "publicada") for (const m of r.consejos) mapa.set(m.id, m);
  }
  return mapa;
}

export function construirVista(
  escenario: EscenarioId | null,
  vehiculo: SubescenarioVehiculo | null,
  ctx: ContextoGuia,
  numero: string,
  datos: DatosGuia = DATOS_ATRAPADO,
): VistaEscenario {
  const mostrarTarjeta = tarjetaAplica(escenario, vehiculo);
  if (escenario === null) return { mostrarTarjeta, pregunta: null, consejos: [], soloLlamar: null };

  const guia = guiaDeEscenario(escenario, vehiculo ?? undefined);
  if (guia.tipo === "preguntar") {
    return { mostrarTarjeta, pregunta: { texto: guia.pregunta, opciones: guia.opciones }, consejos: [], soloLlamar: null };
  }
  if (guia.tipo === "solo-llamar") {
    return { mostrarTarjeta, pregunta: null, consejos: [], soloLlamar: rellenar(guia.texto, numero) };
  }
  const mostrables = mostrablesPorId(guia.ids, ctx, datos);
  const consejos = guia.ids.flatMap((id) => {
    const m = mostrables.get(id);
    return m ? [m.textoCorto ?? m.texto] : [];
  });
  // Con tarjeta a la vista y sin extras no se añade "no mostramos consejos": sería ruido.
  const soloLlamar = consejos.length === 0 && !mostrarTarjeta ? rellenar(guia.respaldo, numero) : null;
  return { mostrarTarjeta, pregunta: null, consejos, soloLlamar };
}

export function prepararGuiaAtrapado(ctx: ContextoGuia, numeros: NumerosParaMostrar, datos: DatosGuia = DATOS_ATRAPADO): GuiaAtrapadoPreparada {
  const numero = numeroParaTexto(numeros);
  const tarjeta = resolverConsejos("SISMO", "atrapado", ctx, datos);
  const lineasTarjeta = tarjeta.estado === "publicada" ? lineasDeTarjeta(tarjeta.consejos) : [];

  const vistas = { inicio: construirVista(null, null, ctx, numero, datos) } as Record<ClaveVista, VistaEscenario>;
  for (const e of ESCENARIOS) {
    vistas[e.id] = construirVista(e.id, null, ctx, numero, datos);
  }
  for (const o of OPCIONES_VEHICULO) {
    vistas[`vehiculo/${o.id}`] = construirVista("vehiculo", o.id, ctx, numero, datos);
  }
  return {
    lineasTarjeta,
    lineaLlamar: rellenar(TEXTO_LLAMAR_Y_DECIR_DONDE, numero),
    rotuloTarjeta: ROTULO_TARJETA,
    sinTarjeta: rellenar(TEXTO_SIN_GUIA_PARA_ESTE_LUGAR, numero),
    vistas,
  };
}
