import type { Metadata } from "next";
import { FormularioSolicitud } from "@/components/solicitar/FormularioSolicitud";
import { FormularioEscrito, WizardSolicitud, elegirFormulario } from "@/components/solicitar-v2";
import { NADIE_RESPONDE, ROTULO_PROYECTO } from "@/content/aviso-proyecto";
import { paisDeParametro } from "@/content/emergencia";
import { esModoDemo, recibeSolicitudesDeEjemplo } from "@/lib/modo";
import { esUiV2 } from "@/lib/ui-version";

export function generateMetadata(): Metadata {
  return {
    title: "Pedir ayuda",
    description: esModoDemo()
      ? `${ROTULO_PROYECTO}. ${NADIE_RESPONDE}`
      : "Cuéntanos qué necesitas y dónde estás. Un coordinador humano revisará tu solicitud.",
  };
}

/**
 * Página servidor: lee PUENTE_MODO y PUENTE_UI y se los pasa al formulario (componente cliente).
 * Ambos se leen en cada petición (el layout raíz es dinámico), igual que el DemoBanner.
 *
 * - v1 (por defecto): el formulario escrito de siempre, sin cambios.
 * - v2: el asistente (5 pasos; 4 sin datos reales, más la confirmación). `?modo=escribir` ("Escribir en vez de elegir") abre el formulario
 *   escrito, que es el MISMO componente v1: no se duplica ni se quita nada.
 */
export default async function SolicitarPage({ searchParams }: { searchParams: Promise<{ modo?: string | string[]; pais?: string | string[] }> }) {
  const modoDemo = esModoDemo();
  const uiV2 = esUiV2();
  const enviaEjemplo = recibeSolicitudesDeEjemplo();
  const sp = await searchParams;
  const formulario = elegirFormulario(uiV2, sp.modo);
  // `?pais=` solo existe si el asistente (o un enlace) lo puso; sin él, Colombia. Presente pero mal
  // formado => "No encuentro" (112), igual que el shell: nunca se adivina Colombia.
  const paisInicial = sp.pais === undefined ? undefined : paisDeParametro(sp.pais);

  if (formulario === "asistente") return <WizardSolicitud modoDemo={modoDemo} enviaEjemplo={enviaEjemplo} paisInicial={paisInicial} />;
  if (uiV2) return <FormularioEscrito modoDemo={modoDemo} enviaEjemplo={enviaEjemplo} paisInicial={paisInicial} />;
  return <FormularioSolicitud modoDemo={modoDemo} enviaEjemplo={enviaEjemplo} />;
}
