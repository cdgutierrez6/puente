import { Aviso } from "@/components/ui";
import type { TarjetaAtrapado as DatosTarjeta } from "./datos-tarjeta";
import {
  ALT_TARJETA,
  AYUDA_TEXTO_TARJETA,
  ETIQUETA_DESCARGAR,
  NOMBRE_ARCHIVO_TARJETA,
  RUTA_TARJETA,
  TEXTO_FUENTE_TARJETA,
  TEXTO_TARJETA_NO_DISPONIBLE,
  TEXTO_TARJETA_PARA_COLOMBIA,
  TITULO_FUENTE,
  TITULO_TARJETA,
  TITULO_TEXTO_TARJETA,
} from "./textos";

/**
 * La imagen para guardar y, debajo, su texto como HTML real: es la alternativa para personas sordas,
 * con baja visión o que usan lector de pantalla. Sin JavaScript: el enlace de descarga es un <a download>.
 * Si ninguna línea pasó la puerta de consejos, no se ofrece una imagen vacía.
 */
export function TarjetaAtrapado({ tarjeta }: { tarjeta: DatosTarjeta }) {
  if (tarjeta.lineas.length === 0) {
    return <Aviso variante="aviso">{TEXTO_TARJETA_NO_DISPONIBLE}</Aviso>;
  }
  return (
    <section aria-labelledby="titulo-tarjeta" className="space-y-4">
      <h2 id="titulo-tarjeta" className="text-xl font-bold">
        {TITULO_TARJETA}
      </h2>
      <p className="text-base">{TEXTO_TARJETA_PARA_COLOMBIA}</p>
      {/* Imagen estática del propio sitio: next/image no aporta nada a un SVG y exige configuración extra. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={RUTA_TARJETA} alt={ALT_TARJETA} className="mx-auto h-auto w-full max-w-sm rounded-[16px] border" />
      <a
        href={RUTA_TARJETA}
        download={NOMBRE_ARCHIVO_TARJETA}
        className="flex min-h-14 items-center justify-center rounded-[16px] border-2 border-current px-4 text-lg font-bold underline-offset-2"
      >
        {ETIQUETA_DESCARGAR}
      </a>

      <h3 className="pt-2 text-lg font-bold">{TITULO_TEXTO_TARJETA}</h3>
      <p className="text-base">{AYUDA_TEXTO_TARJETA}</p>
      <div className="space-y-3 rounded-[16px] border p-4 text-lg">
        <p className="font-bold">{tarjeta.encabezado}</p>
        <ol className="list-decimal space-y-2 pl-6">
          {tarjeta.lineas.map((linea) => (
            <li key={linea}>{linea}</li>
          ))}
        </ol>
        <p className="text-base">{tarjeta.rotulo}</p>
        <p className="text-base">{tarjeta.pie}</p>
      </div>

      <h3 className="pt-2 text-lg font-bold">{TITULO_FUENTE}</h3>
      <p className="text-base">{TEXTO_FUENTE_TARJETA}</p>
      <ul className="space-y-1 text-base">
        {tarjeta.fuentes.map((f) => (
          <li key={f.url}>
            <a className="underline underline-offset-2" href={f.url} target="_blank" rel="noopener noreferrer">
              {f.entidad}: {f.titulo}
            </a>{" "}
            (consultada el {f.fechaConsulta})
          </li>
        ))}
      </ul>
    </section>
  );
}
