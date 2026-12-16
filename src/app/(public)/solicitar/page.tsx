import type { Metadata } from "next";
import Link from "next/link";
import { FormularioSolicitud } from "@/components/solicitar/FormularioSolicitud";
import { HREF_ASISTENTE, WizardSolicitud, elegirFormulario } from "@/components/solicitar-v2";
import { paisDeParametroSeguro } from "@/components/shell-v2/numero-del-shell";
import { esModoDemo } from "@/lib/modo";
import { esUiV2 } from "@/lib/ui-version";
import { TEXTO_WIZARD } from "@/components/solicitar-v2/textos";

export const metadata: Metadata = {
  title: "Pedir ayuda",
  description: "Cuéntanos qué necesitas y dónde estás. Un coordinador humano revisará tu solicitud.",
};

/**
 * Página servidor: lee PUENTE_MODO y PUENTE_UI y se los pasa al formulario (componente cliente).
 * Ambos se leen en cada petición (el layout raíz es dinámico), igual que el DemoBanner.
 *
 * - v1 (por defecto): el formulario escrito de siempre, sin cambios.
 * - v2: el asistente (6 pasos; 5 en demo). `?modo=escribir` ("Escribir en vez de elegir") abre el formulario
 *   escrito, que es el MISMO componente v1: no se duplica ni se quita nada.
 */
export default async function SolicitarPage({ searchParams }: { searchParams: Promise<{ modo?: string | string[]; pais?: string | string[] }> }) {
  const modoDemo = esModoDemo();
  const uiV2 = esUiV2();
  const sp = await searchParams;
  const formulario = elegirFormulario(uiV2, sp.modo);
  // `?pais=` solo existe si el asistente (o un enlace) lo puso; sin él, Colombia. Presente pero mal
  // formado => "No encuentro" (112), igual que el shell: nunca se adivina Colombia.
  const paisInicial = sp.pais === undefined ? undefined : paisDeParametroSeguro(sp.pais);

  if (formulario === "asistente") return <WizardSolicitud modoDemo={modoDemo} paisInicial={paisInicial} />;
  return (
    <>
      {uiV2 && (
        <p className="mx-auto w-full max-w-md px-5 pt-4">
          <Link href={HREF_ASISTENTE} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
            {TEXTO_WIZARD.volverAElegir}
          </Link>
        </p>
      )}
      <FormularioSolicitud modoDemo={modoDemo} sinGuardar={uiV2 && modoDemo} />
    </>
  );
}
