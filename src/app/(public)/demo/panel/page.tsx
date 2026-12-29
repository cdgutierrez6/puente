import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import type { Metadata } from "next";
import Link from "@/components/shell-v2/EnlaceConPais";
import { notFound } from "next/navigation";
import { esModoDemo } from "@/lib/modo";
import { BotonEntrarAlPanel } from "./BotonEntrarAlPanel";

export const metadata: Metadata = {
  title: "Panel de ejemplo · Puente",
  description: "Entra a un panel de Puente con casos de ejemplo. Nada de lo que ves es real.",
  // Página con datos ficticios: nunca debe indexarse.
  robots: { index: false, follow: false },
};

/**
 * Puerta al panel de ejemplo. Solo existe en modo demo: en piloto o producción el botón no
 * puede funcionar (la entrada de ejemplo está cerrada) y ofrecerlo sería prometer algo falso,
 * así que responde 404 antes de renderizar nada.
 */
export default function PanelDeEjemploPage() {
  if (!esModoDemo()) notFound();

  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <p className="inline-block rounded-control bg-amber-100 px-3 py-1 text-sm font-bold text-amber-950">Datos de ejemplo</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">Panel de ejemplo</h1>
      <p className="mt-3 max-w-prose text-lg text-gray-800">
        Así ve su trabajo una organización que coordina la ayuda. Entras con una cuenta ficticia, sin contraseña y sin dar
        datos tuyos. Los casos y las personas son de ejemplo: nada de lo que hagas llega a un equipo de ayuda.
      </p>
      <ul className="mt-5 max-w-prose list-disc space-y-1 pl-5 text-gray-800">
        <li>Verás casos marcados «[Ejemplo]».</li>
        <li>Prueba «Tomar caso» y abre la conversación con quien pidió ayuda.</li>
        <li>Cada noche los casos de ejemplo se restablecen: lo que dejes hoy no estará mañana.</li>
      </ul>
      <div className="mt-8">
        <BotonEntrarAlPanel />
      </div>
      <p className="mt-6 text-sm text-gray-700">
        Si necesitas ayuda de verdad, llama al{" "}
        <EnlaceEmergenciaDelLugar className="font-bold underline" />
        .{" "}
        <Link href="/demo" className="font-semibold text-marca underline">
          Volver al recorrido
        </Link>
      </p>
    </main>
  );
}
