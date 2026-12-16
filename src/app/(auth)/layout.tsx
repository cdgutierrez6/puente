import type { ReactNode } from "react";
import { BandasPublicas } from "@/components/BandasPublicas";
import { ShellV2 } from "@/components/shell-v2";
import { esUiV2 } from "@/lib/ui-version";

/**
 * /ingresar vive fuera de (public) pero es una superficie pública: sin este layout no tendría
 * el 123 (quien llega ahí puede ser una persona en apuros que se equivocó de puerta).
 * Con PUENTE_UI=v2 las bandas son las del shell v2; con v1 el marcado es exactamente el de siempre.
 * Sin footer ni barra inferior a propósito: es una puerta de trabajo para organizaciones, no una
 * superficie de la persona afectada.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {esUiV2() ? <ShellV2 /> : <BandasPublicas />}
      {children}
    </>
  );
}
