import Link from "next/link";
import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { esModoDemo } from "@/lib/modo";

/**
 * Aviso PERSISTENTE de versión de demostración. Se monta en el layout raíz, así que está en toda
 * ruta que lo use (/seguimiento, /ingresar, /panel, 404 y error.tsx). Excepción: global-error.tsx
 * reemplaza al layout raíz y no lo incluye.
 *
 * NO consulta la base de datos, a propósito: depende solo de PUENTE_MODO. El banner de BD
 * (SimulacroBanner) falla cerrado hacia "no mostrar nada" cuando la BD cae; este no puede
 * fallar así. El layout raíz es dinámico (renderiza por petición; ver src/app/layout.tsx), de modo
 * que el valor se lee de PUENTE_MODO en cada petición, no al construir.
 *
 * Sticky: un visitante que baja por la página sigue viendo que los datos no son reales. Por eso
 * es denso (texto xs, poco relleno vertical): ocupa espacio en TODAS las pantallas.
 */
export function DemoBanner() {
  if (!esModoDemo()) return null;

  return (
    <div
      role="region"
      aria-label="Aviso de versión de demostración"
      className="sticky top-0 z-50 bg-gray-900 py-1 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-xs text-white shadow-elev-2 sm:text-sm"
    >
      {/* Texto en línea (no flex): en 320 px fluye en 3 líneas en vez de apilar 4 bloques. */}
      <p className="mx-auto max-w-5xl text-center leading-snug">
        <span className="mr-1.5 inline-block rounded bg-amber-400 px-1.5 py-0.5 align-baseline text-xs font-bold tracking-wide text-amber-950">
          DEMO
        </span>
        Versión de demostración con datos de ejemplo. No ingreses datos reales. Si es una
        emergencia, llama al{" "}
        <EnlaceEmergenciaDelLugar className="font-bold underline" />
        .{" "}
        <Link href="/confianza#estado-del-piloto" className="font-semibold underline underline-offset-2">
          Qué falta para el piloto
        </Link>
      </p>
    </div>
  );
}
