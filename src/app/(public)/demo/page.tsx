import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import type { Metadata } from "next";
import Link from "@/components/shell-v2/EnlaceConPais";
import { notFound } from "next/navigation";
import { GuionNoventaSegundos } from "./GuionNoventaSegundos";
import { RecorridoDemo } from "@/components/demo/RecorridoDemo";
import { pasosRecorrido } from "@/components/demo/pasos";
import { ENLACE_ESTADO_PILOTO } from "@/content/inicio";
import { esModoDemo } from "@/lib/modo";

export const metadata: Metadata = {
  title: "Recorrido de demostración · Puente",
  description: "Recorre Puente en 60 segundos con datos de ejemplo: pedir ayuda, mapa, panel y seguimiento.",
  // Página de demostración: nunca debe indexarse, ni siquiera si el sitio se promueve a producción.
  robots: { index: false, follow: false },
};

/**
 * Casa del recorrido guiado y destino de "Volver al recorrido". Solo existe en modo demo: en
 * piloto o producción los pasos apuntarían a datos de ejemplo que no hay, así que responde 404.
 */
export default function DemoPage() {
  if (!esModoDemo()) notFound();

  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">Recorrido de demostración</h1>
      <p className="mt-3 max-w-prose text-lg text-gray-800">
        Todo lo que verás usa casos ficticios marcados como «[Ejemplo]». No escribas datos reales: si
        necesitas ayuda de verdad, llama al{" "}
        <EnlaceEmergenciaDelLugar className="font-bold underline" />
        .
      </p>
      <div className="mt-8">
        <RecorridoDemo pasos={pasosRecorrido({ entradaDemoDisponible: true })} />
      </div>
      <GuionNoventaSegundos />
      <p className="mt-6 text-sm text-gray-700">
        ¿Qué falta para usar Puente con casos reales?{" "}
        <Link href={ENLACE_ESTADO_PILOTO} className="font-semibold text-marca underline">
          Lee el estado del piloto
        </Link>
        .
      </p>
    </main>
  );
}
