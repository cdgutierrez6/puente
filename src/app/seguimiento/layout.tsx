import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BandasPublicas } from "@/components/BandasPublicas";

/**
 * /seguimiento/<token> es la vista de la víctima: el token es una credencial en la URL.
 * Aquí se fijan los invariantes para TODA ruta bajo /seguimiento (la página los repite; un
 * test cubre ambos): sin indexar, sin canonical (no publicar la URL-credencial como
 * "canónica") y sin Referer hacia terceros.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  alternates: {},
  openGraph: null,
};

export default function SeguimientoLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <BandasPublicas />
      {children}
    </>
  );
}
