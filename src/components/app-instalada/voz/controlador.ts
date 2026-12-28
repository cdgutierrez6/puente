/**
 * Escucha UNA frase con el reconocimiento de voz del navegador. Un solo estado para el panel y los
 * ajustes. No escucha de continuo: cada escucha termina sola (batería y privacidad).
 */
import { interpretarComando, type Comando } from "./comandos";
import type { FalloVoz } from "./textos";

export const CLAVE_VOZ = "puente_voz";

export type EstadoVoz =
  | { fase: "inactivo" }
  | { fase: "escuchando" }
  | { fase: "entendido"; comando: Comando; oido: string }
  | { fase: "fallo"; motivo: FalloVoz };

/** Lo mínimo de SpeechRecognition que se usa (no está en los tipos del DOM). */
interface Reconocimiento {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}
type Constructor = new () => Reconocimiento;

function constructorDeVoz(): Constructor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: Constructor; webkitSpeechRecognition?: Constructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const hayReconocimiento = () => constructorDeVoz() !== undefined;

export function leerVozActiva(): boolean {
  try {
    return window.localStorage.getItem(CLAVE_VOZ) === "1";
  } catch {
    return false;
  }
}

export function guardarVozActiva(activa: boolean): void {
  try {
    if (activa) window.localStorage.setItem(CLAVE_VOZ, "1");
    else window.localStorage.removeItem(CLAVE_VOZ);
    window.dispatchEvent(new Event("storage"));
  } catch {
    /* almacenamiento bloqueado: el modo voz no queda recordado */
  }
}

const INACTIVO: EstadoVoz = { fase: "inactivo" };
let estado: EstadoVoz = INACTIVO;
let actual: Reconocimiento | null = null;
const oyentes = new Set<() => void>();

function fijar(nuevo: EstadoVoz) {
  estado = nuevo;
  oyentes.forEach((o) => o());
}

export const leerEstadoVoz = () => estado;
export const leerEstadoVozEnServidor = () => INACTIVO;
export function suscribirVoz(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

const MOTIVOS: Readonly<Record<string, FalloVoz>> = {
  "not-allowed": "permiso",
  "service-not-allowed": "permiso",
  network: "red",
  "no-speech": "silencio",
};

export function detenerVoz(): void {
  const r = actual;
  actual = null;
  r?.abort();
  fijar(INACTIVO);
}

export function escuchar(): void {
  const Voz = constructorDeVoz();
  if (!Voz) return fijar({ fase: "fallo", motivo: "otro" });
  if (navigator.onLine === false) return fijar({ fase: "fallo", motivo: "red" });
  detenerVoz();
  window.speechSynthesis?.cancel();

  const r = new Voz();
  r.lang = "es-CO";
  r.interimResults = false;
  r.maxAlternatives = 3;
  r.onresult = (e) => {
    if (actual !== r) return;
    actual = null;
    for (const alternativa of Array.from(e.results[0])) {
      const comando = interpretarComando(alternativa.transcript);
      if (comando) return fijar({ fase: "entendido", comando, oido: alternativa.transcript });
    }
    fijar({ fase: "fallo", motivo: "no-entendido" });
  };
  r.onerror = (e) => {
    if (actual !== r) return;
    actual = null;
    const motivo = MOTIVOS[e.error] ?? "otro";
    if (motivo === "permiso") guardarVozActiva(false);
    fijar({ fase: "fallo", motivo });
  };
  r.onend = () => {
    if (actual !== r) return; // ya hubo resultado, error o se detuvo
    actual = null;
    fijar({ fase: "fallo", motivo: "silencio" });
  };
  actual = r;
  fijar({ fase: "escuchando" });
  try {
    r.start();
  } catch (e) {
    console.warn("No se pudo empezar a escuchar.", e);
    actual = null;
    fijar({ fase: "fallo", motivo: "otro" });
  }
}

export function decirEnVozAlta(texto: string): void {
  if (!("speechSynthesis" in window)) return;
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = "es-CO";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(frase);
}
