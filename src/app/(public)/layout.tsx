import { connection } from "next/server";
import type { ReactNode } from "react";
import { BandasPublicas } from "@/components/BandasPublicas";
import { Footer } from "@/components/Footer";
import { BarraInferior, ShellV2 } from "@/components/shell-v2";
import { elegirPortada } from "@/components/vitrina/elegir-portada";
import { esModoDemo } from "@/lib/modo";
import { esUiV2 } from "@/lib/ui-version";

/**
 * Las páginas públicas se renderizan por petición porque el layout raíz es dinámico (nonce de
 * la CSP; ver src/app/layout.tsx). No se declara `revalidate`: sería ignorado y engañaría.
 * La única consulta a BD (aviso de simulacro) sigue cacheada 60 s en SimulacroBanner.
 */
/**
 * Envuelve las superficies PÚBLICAS con las bandas de seguridad y el footer.
 * Con PUENTE_UI=v2 las bandas son las del shell v2 y se suma la barra inferior móvil; con v1
 * (el valor por defecto) el marcado es exactamente el de siempre.
 */
export default async function PublicLayout({ children }: { children: ReactNode }) {
  await connection();
  const v2 = esUiV2();
  return (
    <>
      {v2 ? (
        <ShellV2 portadaRotulaElNumero={elegirPortada({ demo: esModoDemo(), uiV2: v2 }) === "vitrina"} />
      ) : (
        <BandasPublicas />
      )}
      {children}
      <Footer />
      {v2 ? <BarraInferior /> : null}
    </>
  );
}
