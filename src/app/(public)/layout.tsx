import { connection } from "next/server";
import type { ReactNode } from "react";
import { BandasPublicas } from "@/components/BandasPublicas";
import { Footer } from "@/components/Footer";

/**
 * Las páginas públicas se renderizan por petición porque el layout raíz es dinámico (nonce de
 * la CSP; ver src/app/layout.tsx). No se declara `revalidate`: sería ignorado y engañaría.
 * La única consulta a BD (aviso de simulacro) sigue cacheada 60 s en SimulacroBanner.
 */
/** Envuelve las superficies PÚBLICAS con las bandas de seguridad y el footer. */
export default async function PublicLayout({ children }: { children: ReactNode }) {
  await connection();
  return (
    <>
      <BandasPublicas />
      {children}
      <Footer />
    </>
  );
}
