import { resolverNumerosEmergencia } from "@/content/emergencia/resolver";
import { EnlaceAutoridad } from "./EnlaceAutoridad";
import { TITULO_DE_FASE, type GuiaDeAmenaza } from "./armar-guia";
import { AVISO_PENDIENTE_REVISION } from "@/content/guias/tipos";

/** Frase que la página repite en voz alta: la web ayuda, pero no es lo principal bajo escombros. */
export const AVISO_WEB_ES_APOYO =
  "Esta página es un apoyo para leer con calma. Si estás atrapado o hay peligro ahora, llama primero; no dependas de esta página.";

/** Número local primero (invariante del juez). Colombia: el servicio del evento es el del país. */
function LineaEmergenciaPrimero() {
  const numeros = resolverNumerosEmergencia("CO");
  const numero = numeros.estado === "sin-certeza" ? numeros.respaldoGlobal.join(" o ") : numeros.registro.numeroPrincipal;
  return (
    <section aria-label="Emergencia" className="rounded-lg border-2 border-gray-900 p-4">
      <p className="font-semibold">
        Si hay riesgo para la vida, llama primero al{" "}
        {numeros.estado === "sin-certeza" ? (
          <strong>{numero}</strong>
        ) : (
          <a href={`tel:${numero}`} aria-label={`Llamar a emergencias, ${numero}`} className="underline">
            {numero}
          </a>
        )}
        .
      </p>
      <p className="mt-1 text-sm text-gray-700">{AVISO_WEB_ES_APOYO}</p>
    </section>
  );
}

export function GuiaAmenaza({ guia }: { guia: GuiaDeAmenaza }) {
  return (
    <>
      <LineaEmergenciaPrimero />
      {guia.estado === "pendiente" ? (
        <section aria-labelledby="pendiente" className="mt-6 rounded-lg border border-gray-300 p-4">
          <h2 id="pendiente" className="text-lg font-bold">
            {guia.aviso}
          </h2>
          <p className="mt-1 text-sm text-gray-700">
            Guía en revisión. No la mostramos todavía: preferimos no darte un consejo que ningún experto haya
            firmado. Mientras tanto, la fuente es la autoridad.
          </p>
          <div className="mt-3">
            <EnlaceAutoridad fuente={guia.autoridad} />
          </div>
        </section>
      ) : (
        <>
          {guia.fases.map(({ fase, consejos }) => (
            <section key={fase} aria-labelledby={`fase-${fase}`} className="mt-6">
              <h2 id={`fase-${fase}`} className="text-xl font-bold">
                {TITULO_DE_FASE[fase]}
              </h2>
              <ul className="mt-3 space-y-3">
                {consejos.map((c) => (
                  <li key={c.id} className="rounded-lg border border-gray-300 p-4">
                    <p>{c.texto}</p>
                    {c.avisos.map((a) => (
                      <p key={a} className="mt-2 text-sm font-medium text-gray-800">
                        {a}
                      </p>
                    ))}
                    <p className="mt-2 text-xs text-gray-600">
                      {c.etiquetaRevision}
                      {c.revisionVencida ? " · Su revisión está vencida; confirma con la autoridad." : ""}
                    </p>
                    <p className="mt-1 text-xs text-gray-600">
                      Fuente: {c.fuentes.map((f) => `${f.entidad} (consultada el ${f.fechaConsulta})`).join("; ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {guia.fasesPendientes.length > 0 ? (
            <p className="mt-6 text-sm text-gray-700">
              {AVISO_PENDIENTE_REVISION}: {guia.fasesPendientes.map((f) => TITULO_DE_FASE[f].split(":")[0].toLowerCase()).join(", ")}.
            </p>
          ) : null}
          <div className="mt-6">
            <EnlaceAutoridad fuente={guia.autoridad} />
          </div>
        </>
      )}
    </>
  );
}
