import Link from "next/link";
import { Grano } from "@/components/demo/Grano";
import { RecorridoDemo } from "@/components/demo/RecorridoDemo";
import { pasosRecorrido } from "@/components/demo/pasos";
import { ENLACE_CASO_EJEMPLO, RUTA_CASO_EJEMPLO } from "@/core/demo/caso-ejemplo";
import { Boton, Icono } from "@/components/ui";
import { COMO_FUNCIONA, ENLACE_ESTADO_PILOTO, FAQ_INICIO, HECHOS_CONFIANZA, RESPUESTA_DIRECTA, TARJETAS_ROL } from "@/content/inicio";
import { NUMERO_EMERGENCIA_SHELL } from "@/components/shell-v2";
import { NotaNumeroDeColombia } from "@/components/NotaNumeroDeColombia";
import { ACCIONES_HEROE, ACCIONES_URGENTES, APOYO, HECHOS_COMPROBABLES, HEROE, LINEA_EMERGENCIA, PARA_EMPRESAS, SECCION_DEMO } from "./contenido";
import { ANCLA_DEMO, RUTA_EMPRESAS, URL_SPONSORS } from "./enlaces";
import { HeroePuente } from "./HeroePuente";
import { Participar } from "./Participar";

const TITULO_SECCION = "font-display text-2xl font-bold tracking-tight text-balance sm:text-3xl";
const ENLACE_TEXTO = "inline-flex min-h-11 items-center font-semibold text-accion underline underline-offset-2";

/**
 * Portada-vitrina (PUENTE_MODO=demo + PUENTE_UI=v2): convierte una visita en prueba de la demo y,
 * después, en apoyo. Primario = probar, secundario = apoyar, terciario = empresas (informe 10 §10.2).
 *
 * Invariante de seguridad: el 123 está en la barra del shell y, además, en la primera pantalla de
 * esta portada, para que una persona afectada que llegue a la demo por error lo encuentre sin
 * desplazarse. Esta portada NO sirve en piloto/producción (ver `elegirPortada`).
 */
export function PortadaVitrina() {
  return (
    <main id="contenido" className="flex-1 bg-papel text-tinta-2">
      <section className="relative isolate overflow-hidden border-b border-linea-suave">
        <Grano />
        <div className="relative mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-center lg:gap-12 lg:py-20">
          <HeroePuente className="h-auto max-h-[110px] w-full max-w-sm justify-self-center max-sm:order-last [@media(max-height:30rem)]:order-last sm:max-h-none lg:order-2" />
          <div className="lg:order-1">
            <p className="text-sm font-semibold tracking-wide text-accion">{HEROE.etiqueta}</p>
            <p className="mt-2 text-sm">
              {LINEA_EMERGENCIA.pregunta}{" "}
              <a
                href={`tel:${NUMERO_EMERGENCIA_SHELL}`}
                aria-label={LINEA_EMERGENCIA.etiquetaAccesible}
                className="inline-flex min-h-11 items-center gap-1 font-bold underline underline-offset-2"
              >
                <Icono nombre="telefono" tamano={16} />
                {LINEA_EMERGENCIA.accion}
              </a>{" "}
              <NotaNumeroDeColombia />
            </p>
            <ul aria-label="Ayuda urgente" className="m-0 mt-1 grid max-w-sm list-none grid-cols-2 gap-2 p-0">
              {ACCIONES_URGENTES.map((a) => (
                <li key={a.href}>
                  <Boton href={a.href} variante={a.variante} anchoCompleto>
                    {a.etiqueta}
                  </Boton>
                </li>
              ))}
            </ul>
            <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">{HEROE.titulo}</h1>
            <p className="mt-4 max-w-prose text-base leading-relaxed sm:text-lg">{HEROE.descripcion}</p>
            {/* La vitrina solo existe en modo demo, donde el caso de ejemplo está sembrado. */}
            <p className="mt-2">
              <Link href={RUTA_CASO_EJEMPLO} prefetch={false} className={ENLACE_TEXTO}>
                {ENLACE_CASO_EJEMPLO}
              </Link>
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Boton href={ANCLA_DEMO} tamano="grande" icono="mapa">
                {ACCIONES_HEROE.probar}
              </Boton>
              <Boton href={URL_SPONSORS} variante="secundario" tamano="grande" icono="corazon" rel="noopener noreferrer">
                {ACCIONES_HEROE.apoyar}
              </Boton>
              <Boton href={RUTA_EMPRESAS} variante="fantasma" tamano="grande">
                {ACCIONES_HEROE.empresas}
              </Boton>
            </div>
          </div>
        </div>
      </section>

      <section id="recorrido" aria-labelledby="demo-titulo" className="border-b border-linea-suave bg-hueso">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <h2 id="demo-titulo" className={TITULO_SECCION}>
            {SECCION_DEMO.titulo}
          </h2>
          <p className="mt-2 text-tinta-suave-2">{SECCION_DEMO.aviso}</p>
          <div className="mt-6">
            <RecorridoDemo pasos={pasosRecorrido({ entradaDemoDisponible: true })} />
          </div>
        </div>
      </section>

      <section aria-labelledby="que-es" className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[2fr_3fr] lg:gap-14">
        <div>
          <h2 id="que-es" className={TITULO_SECCION}>
            Qué es Puente
          </h2>
          <p className="mt-3 leading-relaxed">{RESPUESTA_DIRECTA}</p>
        </div>
        <div>
          <h3 className="font-display text-lg font-bold">Cómo funciona</h3>
          <ol className="mt-4 border-l-2 border-linea-suave">
            {COMO_FUNCIONA.map((paso, i) => (
              <li key={paso.titulo} className="relative pb-6 pl-6 last:pb-0">
                <span
                  aria-hidden="true"
                  className="absolute -left-[13px] top-0 grid size-6 place-items-center rounded-full bg-accion text-xs font-bold text-sobre-accion"
                >
                  {i + 1}
                </span>
                <h4 className="font-bold">{paso.titulo}</h4>
                <p className="mt-1 text-tinta-suave-2">{paso.descripcion}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="confianza" className="border-y border-linea-suave bg-hueso">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <h2 id="confianza" className={TITULO_SECCION}>
            Por qué puedes confiar
          </h2>
          <ul className="mt-6 divide-y divide-linea-suave border-y border-linea-suave">
            {HECHOS_CONFIANZA.map((h) => (
              <li key={h.titulo} className="grid gap-1 py-4 sm:grid-cols-[1fr_2fr] sm:gap-6">
                <h3 className="font-bold">{h.titulo}</h3>
                <p className="text-tinta-suave-2">{h.descripcion}</p>
              </li>
            ))}
            {HECHOS_COMPROBABLES.map((h) => (
              <li key={h.titulo} className="grid gap-1 py-4 sm:grid-cols-[1fr_2fr] sm:gap-6">
                <h3 className="font-bold">{h.titulo}</h3>
                <p className="text-tinta-suave-2">
                  {h.descripcion}{" "}
                  <a href={h.href} rel="noopener noreferrer" className={ENLACE_TEXTO}>
                    {h.etiquetaEnlace}
                  </a>
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-4">
            <Link href={ENLACE_ESTADO_PILOTO} className={ENLACE_TEXTO}>
              Qué falta antes de recibir casos reales
            </Link>
          </p>
        </div>
      </section>

      <section aria-labelledby="para-quien" className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <h2 id="para-quien" className={TITULO_SECCION}>
          ¿Para quién es?
        </h2>
        <ul className="mt-6 divide-y divide-linea-suave border-y border-linea-suave">
          {[...TARJETAS_ROL, { ...PARA_EMPRESAS, href: RUTA_EMPRESAS }].map((t) => (
            <li key={t.clave} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
              <div>
                <h3 className="font-display text-lg font-bold">{t.titulo}</h3>
                <p className="mt-1 max-w-prose text-tinta-suave-2">{t.descripcion}</p>
              </div>
              <Boton href={t.href} variante="secundario" className="shrink-0">
                {t.etiquetaCta}
              </Boton>
            </li>
          ))}
        </ul>
      </section>

      <Participar />

      <section id="apoyo" aria-labelledby="apoyo-titulo" className="border-y border-linea-suave bg-hueso">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <h2 id="apoyo-titulo" className={TITULO_SECCION}>
            {APOYO.titulo}
          </h2>
          <p className="mt-3 leading-relaxed">{APOYO.texto}</p>
          <p role="note" className="mt-4 rounded-control border-2 border-aviso bg-aviso-fondo p-4 font-semibold text-aviso">
            {APOYO.aclaracion}
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Boton href={URL_SPONSORS} icono="corazon" rel="noopener noreferrer">
              {APOYO.etiquetaCta}
            </Boton>
            <Link href={APOYO.enlaceUso.href} className={ENLACE_TEXTO}>
              {APOYO.enlaceUso.etiqueta}
            </Link>
            <Link href={APOYO.enlaceDonar.href} className={ENLACE_TEXTO}>
              {APOYO.enlaceDonar.etiqueta}
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="dudas" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <h2 id="dudas" className={TITULO_SECCION}>
          Dudas frecuentes
        </h2>
        <div className="mt-6 space-y-3">
          {FAQ_INICIO.map((f) => (
            <details key={f.q} className="rounded-control border border-linea-suave bg-papel p-4">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{f.q}</summary>
              <p className="mt-2 text-tinta-suave-2">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-4">
          <Link href="/preguntas-frecuentes" className={ENLACE_TEXTO}>
            Ver todas las preguntas
          </Link>
        </p>
      </section>
    </main>
  );
}
