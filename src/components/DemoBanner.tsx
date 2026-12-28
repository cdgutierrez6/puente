import Link from "@/components/shell-v2/EnlaceConPais";
import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { AvisoPlegable } from "@/components/AvisoPlegable";
import { esModoDemo } from "@/lib/modo";
import { esUiV2 } from "@/lib/ui-version";

/** La advertencia que SIEMPRE debe verse en la fila plegada del celular: lo importante es no escribir datos reales. */
export const TEXTO_DEMO_RESUMEN = "Datos de ejemplo: no escribas datos reales";

const INSIGNIA =
  "inline-block rounded bg-amber-400 px-1.5 py-0.5 align-baseline text-xs font-bold tracking-wide text-sobre-calido";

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
 * Sticky (v1 y v2 desde 481 px): un visitante que baja por la página sigue viendo que los datos no son
 * reales. Por eso es denso (texto xs, poco relleno vertical): ocupa espacio en TODAS las pantallas.
 *
 * EXCEPCIÓN (celular en horizontal, `bajo-tactil:`): tampoco es sticky; pegado arriba tapaba los títulos. El
 * texto sigue completo arriba de cada página. En escritorio sigue sticky aunque la ventana sea baja.
 *
 * EXCEPCIÓN (v2, <= 480 px): en celular NO es sticky, y es una REDUCCIÓN de alcance asumida, no un
 * detalle de pulido: pegada al borde, la fila de 44 px tapa casi el 8 % de una pantalla de 568 en todo
 * momento y un blanco táctil grande que flota sobre el contenido deja los enlaces pequeños de debajo sin
 * espacio suficiente (axe `target-size`, WCAG 2.5.8; lo midieron cerca/victima).
 *
 * Qué queda y qué no en celular:
 *  - SIEMPRE visible, arriba de CADA página al cargar: la fila plegada ya dice "no escribas datos
 *    reales" (no solo "datos de ejemplo"); el texto completo, el 123 del lugar y "Qué falta para el
 *    piloto" salen con "Ver detalles".
 *  - /solicitar la repite además dentro de su propio contenido (`TEXTO_DEMO.aviso`, visible sin pulsar).
 *  - NO queda aviso persistente al bajar por /mapa, /seguimiento, /apoyar ni ninguna otra pantalla:
 *    quien ya hizo scroll solo lo vuelve a ver al subir. Si el producto decide que eso no es aceptable,
 *    la alternativa es una insignia "DEMO" sticky de ~24 px (no la fila de 44) que no tape la barra del 123.
 */
export function DemoBanner() {
  if (!esModoDemo()) return null;
  const v2 = esUiV2();

  // Texto en línea (no flex): en 320 px fluye en 3 líneas en vez de apilar 4 bloques.
  const aviso = (
    <p className="mx-auto max-w-5xl text-center leading-snug bajo:leading-tight">
      {/* En celular la insignia ya va en la fila plegada (v2): no se repite al desplegar. */}
      <span className={`${INSIGNIA} mr-1.5 ${v2 ? "max-[480px]:hidden" : ""}`}>DEMO</span>
      Versión de demostración con datos de ejemplo. No ingreses datos reales. Si es una
      emergencia, llama al{" "}
      <EnlaceEmergenciaDelLugar className="font-bold underline" />
      .{" "}
      <Link href="/confianza#estado-del-piloto" className="font-semibold underline underline-offset-2">
        Qué falta para el piloto
      </Link>
    </p>
  );

  return (
    <div
      role="region"
      aria-label="Aviso de versión de demostración"
      // Lo mide el menú móvil para no quedar tapado mientras este aviso está pegado arriba.
      data-aviso-fijo
      className={`sticky top-0 z-50 bg-banda py-1 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-xs text-white shadow-elev-2 sm:text-sm bajo-tactil:static bajo:py-0.5 bajo:text-xs ${v2 ? "max-[480px]:static max-[480px]:py-0" : ""}`}
    >
      {/* Solo v2: en celular se pliega a una fila (ver AvisoPlegable). v1 queda exactamente como estaba. */}
      {v2 ? (
        <AvisoPlegable resumen={<><span className={`${INSIGNIA} mr-1.5`}>DEMO</span>{TEXTO_DEMO_RESUMEN}</>}>
          {aviso}
        </AvisoPlegable>
      ) : (
        aviso
      )}
    </div>
  );
}

