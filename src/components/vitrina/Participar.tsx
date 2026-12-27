import Image from "next/image";
import Link from "@/components/shell-v2/EnlaceConPais";
import { ALIARSE, ALTO_CAPTURA, ANCHO_CAPTURA, CAPTURAS, CONTRIBUIR, CORRELO } from "@/content/participar";
import { ENLACE_TEXTO as ENLACE, TITULO_SECCION as TITULO } from "./estilos";
import { DETALLE, ResumenDetalle } from "./ResumenDetalle";


/** Pantallas de la demo, dentro de «Míralo funcionar». */
export function Capturas() {
  return (
      <div className="mt-10">
        <h3 id="capturas-titulo" className="font-display text-xl font-bold">
          Ya está en línea
        </h3>
        <p className="mt-2 text-tinta-suave-2">
          Son pantallas de esta demostración, con datos de ejemplo.{" "}
          <Link href="/demo" className={ENLACE}>
            Pruébala en línea
          </Link>
        </p>
        <ul className="mt-6 grid gap-6 sm:grid-cols-3">
          {CAPTURAS.map((c) => (
            <li key={c.archivo}>
              <figure className="mx-auto max-w-[260px]">
                <Image
                  src={c.archivo}
                  alt={c.alt}
                  width={ANCHO_CAPTURA}
                  height={ALTO_CAPTURA}
                  sizes="260px"
                  className="h-auto w-full rounded-control border border-linea-suave"
                />
                <figcaption className="mt-2 text-center text-sm font-semibold">{c.pie} (datos de ejemplo)</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
  );
}

/** Cómo correrlo y cómo contribuir: plegado, para no cansar a quien no programa. Sin petición de dinero. */
export function ParaQuienPrograma() {
  return (
      <details className={`${DETALLE} border-t border-linea-suave bg-hueso`}>
        <ResumenDetalle className="mx-auto max-w-5xl px-4 py-4 sm:px-6">Para quien programa: córrelo y contribuye</ResumenDetalle>
        <div className="mx-auto grid max-w-5xl gap-10 px-4 pb-10 sm:px-6 lg:grid-cols-2">
          <div className="min-w-0">
            <h2 id="correlo-titulo" className={TITULO}>
              {CORRELO.titulo}
            </h2>
            <p className="mt-2">{CORRELO.introduccion}</p>
            {/* Con scroll propio y enfocable: a 320 px el comando largo no debe ensanchar la página. */}
            <pre tabIndex={0} aria-label="Comandos para correr Puente" className="mt-3 overflow-x-auto whitespace-pre-wrap wrap-anywhere rounded-control border border-linea-suave bg-papel p-3 text-sm">
              <code>{CORRELO.comandos.join("\n")}</code>
            </pre>
            <p className="mt-2 text-sm text-tinta-suave-2">{CORRELO.estado}</p>
            <a href={CORRELO.guia.url} rel="noopener noreferrer" className={ENLACE}>
              {CORRELO.guia.texto}
            </a>
          </div>
          <div>
            <h2 className={TITULO}>{CONTRIBUIR.titulo}</h2>
            <p className="mt-2">{CONTRIBUIR.introduccion}</p>
            <ul className="mt-2">
              {CONTRIBUIR.enlaces.map((e) => (
                <li key={e.url}>
                  <a href={e.url} rel="noopener noreferrer" className={ENLACE}>
                    {e.texto}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/para-empresas#aliarse" className={ENLACE}>
                  {ALIARSE.titulo}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </details>
  );
}
