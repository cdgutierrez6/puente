import type { ReactNode } from "react";
import { BandasPublicas } from "@/components/BandasPublicas";

/**
 * /ingresar vive fuera de (public) pero es una superficie pública: sin este layout no tendría
 * el 123 (quien llega ahí puede ser una persona en apuros que se equivocó de puerta).
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <BandasPublicas />
      {children}
    </>
  );
}
