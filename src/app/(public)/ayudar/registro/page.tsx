import type { Metadata } from "next";
import { RegistroOrganizacion } from "@/components/ayudar/RegistroOrganizacion";
import { esModoDemo } from "@/lib/modo";

export const metadata: Metadata = {
  title: "Registrar mi organización · Puente",
  description: "Registro de organizaciones y colectivos en tres pasos. Un coordinador revisa cada registro antes de que pueda operar.",
  robots: { index: false, follow: false },
};

/**
 * Página servidor delgada: toda la interacción vive en el componente cliente. `esModoDemo()` se
 * resuelve aquí (no en el cliente) porque PUENTE_MODO no se expone al navegador.
 */
export default function RegistroOrgPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6 sm:py-10">
      <RegistroOrganizacion modoDemo={esModoDemo()} />
    </main>
  );
}
