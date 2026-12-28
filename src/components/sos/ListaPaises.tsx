import { ATRIBUTO_CAMBIA_PAIS } from "@/content/emergencia/cambiar-pais";
import { OPCIONES_PAIS } from "@/content/emergencia/paises";
import { TEXTO_ELEGIR_PAIS } from "./textos";

/**
 * Países como enlaces y no un <select>: cambian sin JavaScript y, sin señal, se retienen como los
 * demás. `ruta` es la pantalla a la que se vuelve con el país elegido (Colombia va sin parámetro).
 */
export function ListaPaises({ ruta, pais }: { ruta: string; pais: string }) {
  return (
    <nav aria-label={TEXTO_ELEGIR_PAIS}>
      <p className="font-semibold">{TEXTO_ELEGIR_PAIS}</p>
      <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
        {OPCIONES_PAIS.map((o) => (
          <li key={o.codigo}>
            <a
              className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-2"
              aria-current={o.codigo === pais ? "true" : undefined}
              href={o.codigo === "CO" ? ruta : `${ruta}?pais=${o.codigo}`}
              {...{ [ATRIBUTO_CAMBIA_PAIS]: true }}
            >
              {o.nombre}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
