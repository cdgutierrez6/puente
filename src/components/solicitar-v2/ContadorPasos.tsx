import { BarraPasos } from "../ui";
import { numeroDePaso, totalPasos, type PasoWizard } from "./respuestas";

/**
 * Contador "Paso N de M" del asistente. Aparte del Wizard para poder probar cualquier paso sin
 * recorrer el flujo: en demo el paso interno 5 se muestra como 4 de 5 (no hay salto 3 -> 5).
 */
export function ContadorPasos({ paso, modoDemo }: { paso: PasoWizard; modoDemo: boolean }) {
  return <BarraPasos actual={numeroDePaso(paso, modoDemo)} total={totalPasos(modoDemo)} />;
}
