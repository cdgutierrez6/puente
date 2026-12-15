import Link from "next/link";
import { esModoDemo } from "@/lib/modo";

/**
 * Aviso PERSISTENTE de versión de demostración. Se monta en el layout raíz: está en toda ruta,
 * incluidas /seguimiento, /ingresar, /panel y las páginas de error.
 *
 * NO consulta la base de datos, a propósito: depende solo de PUENTE_MODO. El banner de BD
 * (SimulacroBanner) falla cerrado hacia "no mostrar nada" cuando la BD cae; este no puede
 * fallar así. Como el layout raíz se prerenderiza, el valor se fija al construir: cambiar de
 * modo exige un nuevo deploy (que de todos modos es lo que pasa al cambiar variables en Vercel).
 *
 * Sticky: un visitante que baja por la página sigue viendo que los datos no son reales.
 */
export function DemoBanner() {
  if (!esModoDemo()) return null;

  return (
    <div
      role="region"
      aria-label="Aviso de versión de demostración"
      className="sticky top-0 z-50 bg-gray-900 py-1.5 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-xs text-white shadow-elev-2 sm:text-sm"
    >
      {/* Texto en línea (no flex): en 320 px fluye en 3 líneas en vez de apilar 4 bloques. */}
      <p className="mx-auto max-w-5xl text-center leading-snug">
        <span className="mr-1.5 inline-block rounded bg-amber-400 px-1.5 py-0.5 align-baseline text-xs font-bold tracking-wide text-amber-950">
          DEMO
        </span>
        Versión de demostración con datos de ejemplo. No ingreses datos reales. Si es una
        emergencia, llama al{" "}
        <a href="tel:123" className="font-bold underline">
          123
        </a>
        .{" "}
        <Link href="/confianza#estado-del-piloto" className="font-semibold underline underline-offset-2">
          Qué falta para el piloto
        </Link>
      </p>
    </div>
  );
}
