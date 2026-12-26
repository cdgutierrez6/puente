import { formatearUsd } from "@/content/apoyo";
import { TEXTOS_RENDICION, type LineaDeCosto } from "@/content/apoyo-hitos";

interface Props {
  lineas: readonly LineaDeCosto[];
  /** Suma de las líneas; solo se muestra cuando la meta está publicada. */
  totalCentavos: number | null;
}

const ENLACE = "inline-flex min-h-11 items-center font-semibold underline underline-offset-2 wrap-anywhere";

/** "https://vercel.com/pricing" -> "vercel.com" (el texto del enlace dice a dónde va). */
const dominio = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/**
 * Desglose del costo mensual estimado: cada línea con su rótulo (verificado o estimado, en TEXTO,
 * no solo color), lo que no sabemos, la fuente del precio y la de contexto por separado. Sin estado: lo pinta ApoyoVista.
 */
export function TablaCostos({ lineas, totalCentavos }: Props) {
  return (
    <details className="mt-4 rounded-lg border border-gray-300 bg-white p-4">
      <summary className="min-h-11 cursor-pointer font-semibold">{TEXTOS_RENDICION.tituloCostos}</summary>
      {/* Lista y no <table>: en mobile cada línea cabe sin scroll horizontal y se lee de arriba abajo. */}
      <ul className="mt-3 space-y-4" aria-label="Líneas del costo mensual estimado de infraestructura">
        {lineas.map((l) => (
          <li key={l.concepto} className="border-b border-gray-200 pb-3 text-sm">
            <p className="text-gray-900">{l.concepto}</p>
            <p className="mt-1">
              <span className="font-bold">{formatearUsd(l.centavos)} al mes</span>
              {" · "}
              <span className="rounded border border-gray-900 px-1.5 py-0.5 font-semibold">
                {l.tipo === "verificado" ? TEXTOS_RENDICION.rotuloVerificado : TEXTOS_RENDICION.rotuloEstimado}
              </span>
              {" · "}
              {l.fechaVerificacion === null
                ? `Cifra del diseño del ${l.fechaDelDato}; sin confirmar en la fuente`
                : `Confirmada en la fuente el ${l.fechaVerificacion}`}
            </p>
            <p className="mt-1 text-gray-900">
              <strong>{TEXTOS_RENDICION.salvedadEtiqueta}:</strong> {l.salvedad}
            </p>
            <ul>
              {l.precioFuentes.map((url) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className={ENLACE}>
                    {TEXTOS_RENDICION.fuentePrecio}: {dominio(url)} (abre otra página)
                  </a>
                </li>
              ))}
              {l.contextoFuentes.map((url) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className={ENLACE}>
                    {TEXTOS_RENDICION.fuenteContexto}: {dominio(url)} (abre otra página)
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {totalCentavos !== null && (
        <p className="mt-3 font-bold">Suma estimada: {formatearUsd(totalCentavos)} al mes</p>
      )}
    </details>
  );
}
