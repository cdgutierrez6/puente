import type { ReactNode } from "react";
import { SafetyBanner } from "@/components/SafetyBanner";
import { SimulacroBanner } from "@/components/SimulacroBanner";
import { Footer } from "@/components/Footer";

// El aviso de SIMULACRO refleja el estado del incidente ACTUAL: debe renderizarse por petición,
// no hornearse en build (un banner de seguridad estático que miente sería peligroso).
export const dynamic = "force-dynamic";

/** Envuelve las superficies PÚBLICAS con la banda 123-first, el aviso de simulacro y el footer. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SafetyBanner />
      <SimulacroBanner />
      {children}
      <Footer />
    </>
  );
}
