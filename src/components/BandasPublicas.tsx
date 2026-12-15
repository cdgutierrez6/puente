import { Suspense } from "react";
import { CabeceraPublica } from "./CabeceraPublica";
import { EnlaceSaltar } from "./EnlaceSaltar";
import { SafetyBanner } from "./SafetyBanner";
import { SimulacroBanner } from "./SimulacroBanner";

/**
 * Lo que toda superficie pública lleva arriba, en este orden: el enlace "Saltar al contenido",
 * el 123 (estático, sin BD), el aviso de simulacro (aislado en Suspense + fail-safe, para que una
 * BD lenta no bloquee la página) y la cabecera con el enlace a Inicio. El 123 va antes que la
 * cabecera a propósito: en una emergencia es lo primero que debe verse.
 * Una sola composición para los tres layouts públicos: así nada de esto puede faltar en uno solo.
 * El aviso de DEMO (por entorno) vive en el layout raíz, no aquí.
 */
export function BandasPublicas() {
  return (
    <>
      <EnlaceSaltar />
      <SafetyBanner />
      <Suspense fallback={null}>
        <SimulacroBanner />
      </Suspense>
      <CabeceraPublica />
    </>
  );
}
