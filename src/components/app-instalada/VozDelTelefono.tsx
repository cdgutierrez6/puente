import { AYUDAS_DE_VOZ, CONSULTADO_EL, NOTA_VOZ_TELEFONO, TITULO_VOZ_TELEFONO } from "@/content/voz-telefono";

export function VozDelTelefono() {
  return (
    <section aria-labelledby="titulo-voz-telefono" className="space-y-3">
      <h2 id="titulo-voz-telefono" className="text-xl font-bold">
        {TITULO_VOZ_TELEFONO}
      </h2>
      <ul className="space-y-3 text-base">
        {AYUDAS_DE_VOZ.map((a) => (
          <li key={a.fuente.url}>
            <p>{a.texto}</p>
            <a className="inline-flex min-h-11 items-center underline underline-offset-2" href={a.fuente.url} rel="noopener noreferrer">
              {a.fuente.nombre}
            </a>
          </li>
        ))}
      </ul>
      <p className="text-base font-semibold">{NOTA_VOZ_TELEFONO}</p>
      <p className="text-base">Consultado el {CONSULTADO_EL}.</p>
    </section>
  );
}
