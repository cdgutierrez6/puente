import { Suspense, type ReactNode } from "react";
import { SafetyBanner } from "@/components/SafetyBanner";
import { SimulacroBanner } from "@/components/SimulacroBanner";
import { Footer } from "@/components/Footer";

// El aviso de SIMULACRO refleja el estado del incidente ACTUAL: se renderiza por petición.
export const dynamic = "force-dynamic";

/**
 * Envuelve las superficies PÚBLICAS con la banda 123-first (estática, SIN DB), el aviso de
 * simulacro (aislado en Suspense + fail-safe → una DB lenta/caída nunca bloquea el 123 ni el
 * contenido de la página) y el footer.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SafetyBanner />
      <Suspense fallback={null}>
        <SimulacroBanner />
      </Suspense>
      {children}
      <Footer />
    </>
  );
}
