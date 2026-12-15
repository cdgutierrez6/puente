import type { Metadata } from "next";
import { connection } from "next/server";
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

export default async function SeguimientoLayout({ children }: { children: ReactNode }) {
  // Sin esto el layout intenta prerenderizar sus bandas (y su lectura de BD) durante `next build`.
  await connection();
  return (
    <>
      <BandasPublicas />
      {children}
    </>
  );
}
