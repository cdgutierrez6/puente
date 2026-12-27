import Link from "@/components/shell-v2/EnlaceConPais";
import { Boton } from "@/components/ui";
import { APOYO, PUERTA_PERSONAS } from "./contenido";
import { URL_SPONSORS } from "./enlaces";
import { ENLACE_TEXTO, TITULO_SECCION } from "./estilos";
import { HeroePuente } from "./HeroePuente";
import { ImagenIlustrativa } from "./ImagenIlustrativa";
import { ILUSTRACIONES } from "./imagenes";
import { PuenteAlEntrar } from "./PuenteAlEntrar";

const PUERTA = "flex flex-col gap-3 rounded-2xl border border-linea-suave bg-papel p-5 shadow-elev-2";

/**
 * Dos formas de sumarse, separadas a propósito: dinero para el software y tiempo para las personas.
 * La imagen va fuera de las dos tarjetas, para que ninguna cara parezca respaldar la petición.
 */
export function Sumate() {
  return (
    <section id="apoyo" aria-labelledby="apoyo-titulo" className="border-y border-linea-suave bg-hueso">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-center lg:gap-14">
          <div>
            <h2 id="apoyo-titulo" className={TITULO_SECCION}>
              {APOYO.titulo}
            </h2>
            <PuenteAlEntrar>
              <HeroePuente className="mt-4 h-auto w-full max-w-sm" />
            </PuenteAlEntrar>
          </div>
          <ImagenIlustrativa imagen={ILUSTRACIONES.vecinos} sizes="(min-width: 1024px) 460px, calc(100vw - 2rem)" />
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <div className={PUERTA}>
            <h3 className="font-display text-lg font-bold">{APOYO.subtitulo}</h3>
            <p className="leading-relaxed">{APOYO.texto}</p>
            <p role="note" className="rounded-control border-2 border-aviso bg-aviso-fondo p-4 font-semibold text-aviso">
              {APOYO.aclaracion}
            </p>
            <Boton href={URL_SPONSORS} icono="corazon" rel="noopener noreferrer">
              {APOYO.etiquetaCta}
            </Boton>
            <Link href={APOYO.enlaceUso.href} className={ENLACE_TEXTO}>
              {APOYO.enlaceUso.etiqueta}
            </Link>
          </div>
          <div className={PUERTA}>
            <h3 className="font-display text-lg font-bold">{PUERTA_PERSONAS.titulo}</h3>
            <p className="leading-relaxed">{PUERTA_PERSONAS.texto}</p>
            <Boton href={PUERTA_PERSONAS.href} variante="secundario">
              {PUERTA_PERSONAS.etiquetaCta}
            </Boton>
            <Link href={APOYO.enlaceDonar.href} className={ENLACE_TEXTO}>
              {APOYO.enlaceDonar.etiqueta}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
