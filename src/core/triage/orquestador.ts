import type { EntradaTriage, ResultadoTriage, MotorTriage } from "./contract";
import { motorReglas } from "./reglas";
import { motorIA } from "./ia";
import { TIMEOUT_IA_MS } from "./limites";
import { tieneClaudeApi } from "../../lib/env";

/**
 * Orquestador de triage. Regla de oro: NUNCA deja caer una solicitud.
 *
 * - Si hay API de IA y el circuit-breaker está cerrado → intenta IA.
 * - Si la IA lanza (timeout, error, salida inválida) → cae a reglas y suma fallo al breaker.
 * - Si el breaker se abre (N fallos seguidos) → usa reglas directo durante un enfriamiento,
 *   evitando martillar una API caída durante una emergencia.
 *
 * El motor de reglas es puro y no lanza → es el piso de seguridad garantizado.
 */

const UMBRAL_FALLOS = 3;
const ENFRIAMIENTO_MS = 60_000;

interface EstadoBreaker {
  fallosSeguidos: number;
  abiertoHasta: number; // epoch ms; 0 = cerrado
}

const breaker: EstadoBreaker = { fallosSeguidos: 0, abiertoHasta: 0 };

function breakerAbierto(ahora: number): boolean {
  return breaker.abiertoHasta > ahora;
}

function registrarExito(): void {
  breaker.fallosSeguidos = 0;
  breaker.abiertoHasta = 0;
}

function registrarFallo(ahora: number): void {
  breaker.fallosSeguidos += 1;
  if (breaker.fallosSeguidos >= UMBRAL_FALLOS) {
    breaker.abiertoHasta = ahora + ENFRIAMIENTO_MS;
    breaker.fallosSeguidos = 0;
  }
}

/** Logger mínimo; se reemplaza por el estructurado del proyecto en la capa de app. */
function avisar(msg: string, err?: unknown): void {
  const detalle = err instanceof Error ? err.message : "";
  console.warn(`[triage] ${msg}${detalle ? `: ${detalle}` : ""}`);
}

/** Rechaza si `promesa` no resuelve en `ms`. El timer se limpia siempre (sin timers colgados). */
function conTope<T>(promesa: Promise<T>, ms: number): Promise<T> {
  let temporizador: ReturnType<typeof setTimeout>;
  const tope = new Promise<never>((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new Error(`La IA superó el tope de ${ms} ms.`)), ms);
  });
  return Promise.race([promesa, tope]).finally(() => clearTimeout(temporizador));
}

/**
 * La IA nunca puede BAJAR una urgencia de vida que las reglas ya detectaron (atrapado, no respira,
 * inconsciente…): un falso negativo cuesta una vida, un falso positivo cuesta una prioridad.
 * Solo se escala hacia CRITICO_VIDA; en el resto de niveles manda el criterio de la IA.
 */
function aplicarPisoDeVida(ia: ResultadoTriage, reglas: ResultadoTriage): ResultadoTriage {
  if (reglas.urgencia !== "CRITICO_VIDA" || ia.urgencia === "CRITICO_VIDA") return ia;
  return {
    ...ia,
    urgencia: "CRITICO_VIDA",
    flags: {
      ...ia.flags,
      atrapados: ia.flags.atrapados || reglas.flags.atrapados,
      heridos: ia.flags.heridos || reglas.flags.heridos,
    },
  };
}

async function clasificar(entrada: EntradaTriage): Promise<ResultadoTriage> {
  const ahora = Date.now();
  const puedeUsarIA = tieneClaudeApi() && !breakerAbierto(ahora);

  if (puedeUsarIA) {
    let porIA: ResultadoTriage | null = null;
    try {
      porIA = await conTope(motorIA.clasificar(entrada), TIMEOUT_IA_MS);
      registrarExito();
    } catch (err) {
      registrarFallo(Date.now());
      avisar("IA falló, usando fallback por reglas", err);
      // continúa al fallback
    }
    if (porIA) return aplicarPisoDeVida(porIA, await motorReglas.clasificar(entrada));
  }

  // Fallback determinista (nunca lanza).
  return motorReglas.clasificar(entrada);
}

export const motorTriage: MotorTriage = { clasificar };

/** Solo para tests: reinicia el estado del breaker. */
export function _resetBreaker(): void {
  breaker.fallosSeguidos = 0;
  breaker.abiertoHasta = 0;
}
