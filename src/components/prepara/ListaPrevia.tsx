import { LIMITES_HONESTOS, PASOS_PREVIOS, TITULO_LIMITE_HONESTO, TITULO_LISTA_PREVIA } from "./textos";

/** Pasos para dejar el teléfono listo y los límites de Puente, dichos sin adornos. */
export function ListaPrevia() {
  return (
    <>
      <section aria-labelledby="titulo-lista-previa" className="space-y-3">
        <h2 id="titulo-lista-previa" className="text-xl font-bold">
          {TITULO_LISTA_PREVIA}
        </h2>
        <ol className="space-y-3">
          {PASOS_PREVIOS.map((p, i) => (
            <li key={p.titulo} className="rounded-[16px] border p-4">
              <p className="text-lg font-bold">
                {i + 1}. {p.titulo}
              </p>
              <p className="text-base">{p.detalle}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="titulo-limites" className="space-y-3">
        <h2 id="titulo-limites" className="text-xl font-bold">
          {TITULO_LIMITE_HONESTO}
        </h2>
        <ul className="list-disc space-y-2 pl-6 text-base">
          {LIMITES_HONESTOS.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
