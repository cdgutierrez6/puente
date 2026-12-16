import { Suspense } from "react";
import { EnlaceSaltar } from "@/components/EnlaceSaltar";
import { SimulacroBanner } from "@/components/SimulacroBanner";
import { BarraEmergencia } from "./BarraEmergencia";
import { CabeceraV2 } from "./CabeceraV2";

/**
 * Lo que toda superficie pública v2 lleva arriba, en el MISMO orden que `BandasPublicas` (v1):
 * Saltar al contenido → 123 → aviso de simulacro → cabecera. El 123 va antes que la cabecera a
 * propósito. Reutiliza `EnlaceSaltar` y `SimulacroBanner` tal cual: una sola fuente de verdad.
 * La barra inferior (`BarraInferior`) se monta aparte, al final del layout.
 */
export function ShellV2() {
  return (
    <>
      <EnlaceSaltar />
      <BarraEmergencia />
      <Suspense fallback={null}>
        <SimulacroBanner />
      </Suspense>
      <CabeceraV2 />
    </>
  );
}
