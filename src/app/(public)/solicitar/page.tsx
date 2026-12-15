import type { Metadata } from "next";
import { FormularioSolicitud } from "@/components/solicitar/FormularioSolicitud";
import { esModoDemo } from "@/lib/modo";

export const metadata: Metadata = {
  title: "Pedir ayuda",
  description: "Cuéntanos qué necesitas y dónde estás. Un coordinador humano revisará tu solicitud.",
};

/**
 * Página servidor: lee PUENTE_MODO y se lo pasa al formulario (componente cliente) como prop.
 * El modo se fija al construir, igual que el DemoBanner del layout: cambiarlo exige un deploy.
 */
export default function SolicitarPage() {
  return <FormularioSolicitud modoDemo={esModoDemo()} />;
}
