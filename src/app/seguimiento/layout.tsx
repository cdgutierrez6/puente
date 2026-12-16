import type { Metadata } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { BandasPublicas } from "@/components/BandasPublicas";
import { BarraInferior, ShellV2 } from "@/components/shell-v2";
import { esUiV2 } from "@/lib/ui-version";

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
  const v2 = esUiV2();
  // v2: mismas bandas que el resto de superficies públicas + barra inferior móvil (Ayuda · Mapa ·
  // Mi caso · Llamar). Sin footer: aquí no hay patrocinio ni nada ajeno al caso de la persona.
  return (
    <>
      {v2 ? <ShellV2 /> : <BandasPublicas />}
      {children}
      {v2 ? <BarraInferior /> : null}
    </>
  );
}
