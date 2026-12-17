import { clasesBoton } from "@/components/ui";
import { rutaConPais } from "./rutas";
import { ENTRADA_ATRAPADO, ENTRADA_CERCA, RUTAS_ATRAPADO, TITULO_ENTRADAS } from "./textos";

/**
 * Slot de /sos con las dos entradas del modo atrapado. Va DESPUÉS de la llamada y de compartir
 * ubicación: no mueve el primer foco. Enlaces planos (sin el componente de enlaces del enrutador): /sos no hace peticiones
 * por su cuenta, ni siquiera de precarga.
 *
 * La entrada "cerca" apunta a /sos/cerca (T10.12).
 */
export function EntradasAtrapado({ pais }: { pais: string }) {
  return (
    <section aria-labelledby="titulo-entradas-atrapado" className="space-y-3">
      <h2 id="titulo-entradas-atrapado" className="text-xl font-bold">
        {TITULO_ENTRADAS}
      </h2>
      <ul className="space-y-3">
        {[
          { ...ENTRADA_ATRAPADO, ruta: RUTAS_ATRAPADO.inicio },
          { ...ENTRADA_CERCA, ruta: RUTAS_ATRAPADO.cerca },
        ].map((e) => (
          <li key={e.ruta} className="space-y-1">
            <a href={rutaConPais(e.ruta, pais)} className={clasesBoton("primario", "grande", true)}>
              {e.texto}
            </a>
            <p className="text-base">{e.ayuda}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
