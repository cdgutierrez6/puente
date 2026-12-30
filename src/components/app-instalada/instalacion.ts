/**
 * Estado de instalación de la app, en un solo lugar. Android y escritorio (Chromium) avisan con
 * `beforeinstallprompt`; iPhone/iPad no tienen ese aviso y la persona lo hace desde "Compartir".
 */
interface EventoInstalar extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** "prompt": hay botón nativo. "ios": se explican los pasos. "manual": no hay botón y se dice dónde probar. "no": ya instalada. */
export type ModoInstalar = "prompt" | "ios" | "manual" | "no";

let evento: EventoInstalar | null = null;
let instalada = false;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((o) => o());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // el botón propio decide cuándo pedirlo
    evento = e as EventoInstalar;
    avisar();
  });
  window.addEventListener("appinstalled", () => {
    instalada = true;
    evento = null;
    avisar();
  });
}

export function estaInstalada(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPadOS se presenta como Mac: se distingue por tener pantalla táctil. Pura. */
export function esIos(userAgent: string, puntosTactiles: number): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && puntosTactiles > 1);
}

export function modoInstalar(): ModoInstalar {
  if (instalada || estaInstalada()) return "no";
  if (evento) return "prompt";
  return esIos(navigator.userAgent, navigator.maxTouchPoints) ? "ios" : "manual";
}

export function suscribirInstalacion(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

/** El aviso del navegador solo se puede usar una vez: se suelta acepte o no. */
export async function pedirInstalacion(): Promise<void> {
  const actual = evento;
  if (!actual) return;
  evento = null;
  try {
    await actual.prompt();
    if ((await actual.userChoice).outcome === "accepted") instalada = true;
  } catch (e) {
    console.warn("No se pudo abrir el instalador del navegador.", e);
  }
  avisar();
}
