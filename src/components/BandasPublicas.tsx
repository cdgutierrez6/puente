import { Suspense } from "react";
import { SafetyBanner } from "./SafetyBanner";
import { SimulacroBanner } from "./SimulacroBanner";

/**
 * Bandas que toda superficie pública lleva arriba: el 123 (estático, sin BD) y el aviso de
 * simulacro (aislado en Suspense + fail-safe, para que una BD lenta no bloquee la página).
 * Una sola composición para los tres layouts públicos: así el 123 no puede faltar en uno solo.
 * El aviso de DEMO (por entorno) vive en el layout raíz, no aquí.
 */
export function BandasPublicas() {
  return (
    <>
      <SafetyBanner />
      <Suspense fallback={null}>
        <SimulacroBanner />
      </Suspense>
    </>
  );
}
