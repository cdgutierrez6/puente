import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SimulacroBanner } from "@/components/SimulacroBanner";

/**
 * Guard server-side de TODO /panel (defensa en profundidad junto al proxy): sin sesión o rol
 * PUBLICO → a /ingresar. Evita que una página nueva bajo /panel se olvide de comprobar auth.
 */
/** Roles con acceso al panel. Allowlist → FALLA CERRADO ante un rol desconocido/ausente. */
const ROLES_PANEL = new Set(["VOLUNTARIO", "COORDINADOR", "ADMIN"]);

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user || !ROLES_PANEL.has(session.user.rol)) redirect("/ingresar");
  return (
    <>
      <Suspense fallback={null}>
        <SimulacroBanner />
      </Suspense>
      {children}
    </>
  );
}

