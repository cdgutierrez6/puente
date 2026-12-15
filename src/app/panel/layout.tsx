import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { sesionVigente } from "@/lib/usuario-vigente";
import { puedeEntrarAlPanel } from "./roles";
import { SimulacroBanner } from "@/components/SimulacroBanner";

/**
 * Guard server-side de TODO /panel (defensa en profundidad junto al proxy): sin sesión o rol
 * PUBLICO → a /ingresar. Evita que una página nueva bajo /panel se olvide de comprobar auth.
 */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  // Rol y suspensión salen de la BD, no del JWT: una cuenta suspendida o degradada sale al instante.
  const user = await sesionVigente();
  if (!user || !puedeEntrarAlPanel(user.rol)) redirect("/ingresar");
  return (
    <>
      <Suspense fallback={null}>
        <SimulacroBanner />
      </Suspense>
      {children}
    </>
  );
}

