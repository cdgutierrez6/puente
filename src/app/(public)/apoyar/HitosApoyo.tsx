import { formatearUsd } from "@/content/apoyo";
import { ETIQUETA_ESTADO, TEXTOS_RENDICION, urlDeEvidencia, type Hito } from "@/content/apoyo-hitos";

const ENLACE = "inline-flex min-h-11 items-center font-semibold underline underline-offset-2";

/**
 * Hitos que el apoyo ayudaría a financiar, en una sola columna (mobile primero). El estado va en
 * texto y con borde, nunca solo en color; sin fechas ni plazos. Sin estado: solo pinta los datos.
 */
export function HitosApoyo({ hitos }: { hitos: readonly Hito[] }) {
  return (
    <ol className="mt-4 space-y-4" aria-label={TEXTOS_RENDICION.tituloHitos}>
      {hitos.map((h, i) => {
        const estado = ETIQUETA_ESTADO[h.estado];
        return (
          <li key={h.id} className="rounded-xl border border-gray-300 bg-white p-4">
            {/* Plegado: en celular se ven todos los títulos y estados sin recorrer varias pantallas
                antes del botón de apoyo. El primero queda abierto para mostrar cómo se lee uno. */}
            <details open={i === 0}>
              <summary className="min-h-11 cursor-pointer">
                <h3 className="inline text-lg font-bold">{h.titulo}</h3>{" "}
                <span className="inline-block rounded border border-gray-900 px-2 py-0.5 text-sm font-semibold">
                  {estado.corta}
                </span>
              </summary>
              <p className="mt-2 text-sm text-gray-700">{estado.explicacion}</p>
              <p className="mt-2 text-gray-800">{h.descripcion}</p>
              <p className="mt-2 text-gray-800">
                <strong>{TEXTOS_RENDICION.queFinanciaEtiqueta}:</strong> {h.queFinancia}
              </p>
              {h.necesitaHumano && <p className="mt-2 text-gray-800">{TEXTOS_RENDICION.necesitaHumano}</p>}
              <p className="mt-2 text-gray-800">
                {h.costoMensualCentavos === null ? (
                  TEXTOS_RENDICION.costoNoVerificado
                ) : (
                  <>{TEXTOS_RENDICION.costoEstimadoEtiqueta}: {formatearUsd(h.costoMensualCentavos)}</>
                )}
                . {h.notaCosto}
              </p>
              {h.costoFuentes.length > 0 && (
                <ul className="mt-1">
                  {h.costoFuentes.map((url) => (
                    <li key={url}>
                      <a href={url} target="_blank" rel="noopener noreferrer" className={`${ENLACE} break-all text-sm`}>
                        Fuente del costo: {new URL(url).hostname.replace(/^www\./, "")} (abre otra página)
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-sm font-semibold">{TEXTOS_RENDICION.evidenciaEtiqueta}:</p>
              <ul className="text-sm">
                {h.evidencia.map((e) => (
                  <li key={e.ruta}>
                    <a href={urlDeEvidencia(e)} target="_blank" rel="noopener noreferrer" className={ENLACE}>
                      {e.etiqueta} (abre otra página)
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
