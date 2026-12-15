import type { Metadata } from "next";
import { FormularioSolicitud } from "@/components/solicitar/FormularioSolicitud";
import { esModoDemo } from "@/lib/modo";

export const metadata: Metadata = {
  title: "Pedir ayuda",
  description: "Cuéntanos qué necesitas y dónde estás. Un coordinador humano revisará tu solicitud.",
};

/**
 * Página servidor: lee PUENTE_MODO y se lo pasa al formulario (componente cliente) como prop.
 * El modo se lee de PUENTE_MODO en cada petición (el layout raíz es dinámico), igual que el DemoBanner.
 */
export default function SolicitarPage() {
  return <FormularioSolicitud modoDemo={esModoDemo()} />;
}
