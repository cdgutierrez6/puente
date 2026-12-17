import { Boton } from "../ui";
import { LineaEmergencia } from "../sos/LineaEmergencia";
import { resolverNumerosEmergencia } from "../../content/emergencia";
import { TEXTO_NO_REGISTRADA } from "../../content/solicitud-no-registrada";
import { TEXTO_SIN_RESPUESTA_ASEGURADA } from "../sos/textos";
import type { Respuestas } from "./respuestas";
import { TEXTO_FUERA_DE_COLOMBIA_WIZARD as T } from "./textos";

/**
 * Pantalla para quien está fuera de Colombia (invariante 4): el número local de emergencia VA PRIMERO,
 * se dice con todas las letras que la solicitud NO se registró y no se crea ningún caso. No se
 * ofrece seguir ni enviar nada: ese camino no existe para este país hasta que D8 cambie.
 */
export function FueraDeColombia({ pais }: { pais: Respuestas["pais"] }) {
  const iso = pais?.tipo === "opcion" ? pais.codigo : null;
  const numeros = resolverNumerosEmergencia(iso);
  return (
    <section aria-labelledby="titulo-fuera-de-colombia" className="flex flex-col gap-4">
      <p className="text-base font-semibold">{T.llamaPrimero}</p>
      <LineaEmergencia numeros={numeros} />
      <h3 id="titulo-fuera-de-colombia" className="text-xl font-bold">
        {T.titulo}
      </h3>
      <p className="text-base">
        <strong>{TEXTO_NO_REGISTRADA}</strong>
      </p>
      <p className="text-base">{TEXTO_SIN_RESPUESTA_ASEGURADA}</p>
      <p className="text-base">{T.organizaciones}</p>
      <Boton href={T.enlaceOrganizaciones.href} variante="secundario" anchoCompleto>
        {T.enlaceOrganizaciones.texto}
      </Boton>
    </section>
  );
}
