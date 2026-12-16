import type { Metadata } from "next";
import { META_COSTO_MENSUAL_CENTAVOS, TIER_ORGANIZACION } from "@/content/apoyo";
import { ApoyoVista } from "./ApoyoVista";
import { leerLibroDeFondos } from "./libro";

export const metadata: Metadata = {
  title: "Apoyar el proyecto · Puente",
  description:
    "Cómo apoyar el software de Puente en GitHub Sponsors, en qué se usaría el dinero y el libro público de fondos. Apoyar el software no es donar a damnificados.",
  alternates: { canonical: "/apoyar" },
};

export default function ApoyarPage() {
  return (
    <ApoyoVista
      libro={leerLibroDeFondos()}
      metaCostoMensualCentavos={META_COSTO_MENSUAL_CENTAVOS}
      precioOrganizacionUsd={TIER_ORGANIZACION.precioUsd}
      mesActual={new Date().toISOString().slice(0, 7)}
    />
  );
}
