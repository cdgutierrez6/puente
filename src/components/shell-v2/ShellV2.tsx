import { Suspense } from "react";
import { SimulacroBanner } from "@/components/SimulacroBanner";
import { BarraEmergencia } from "./BarraEmergencia";
import { CabeceraV2 } from "./CabeceraV2";

/**
 * Lo que toda superficie pública v2 lleva arriba, en el MISMO orden que `BandasPublicas` (v1):
 * 123 → aviso de simulacro → cabecera (el "Saltar al contenido" es del layout raíz, antes del aviso
 * de demo). El 123 va antes que la cabecera a propósito. Reutiliza `SimulacroBanner` (una sola fuente de verdad del texto); solo le pide `plegable`, que en
 * celular lo reduce a una fila con "Ver detalles" (ver AvisoPlegable).
 * La barra inferior (`BarraInferior`) se monta aparte, al final del layout.
 */
export function ShellV2({ portadaRotulaElNumero = false }: { portadaRotulaElNumero?: boolean } = {}) {
  return (
    <>
      <BarraEmergencia portadaRotulaElNumero={portadaRotulaElNumero} />
      <Suspense fallback={null}>
        <SimulacroBanner plegable />
      </Suspense>
      <CabeceraV2 />
    </>
  );
}
