import { AplicarPaisRecordado } from "@/components/app-instalada/AplicarPaisRecordado";
import { BloqueAppDelSitio } from "@/components/app-instalada/BloqueAppDelSitio";
import { AvisoLineasDeColombia } from "@/components/AvisoLineasDeColombia";
import Link from "@/components/shell-v2/EnlaceConPais";
import { Grano } from "@/components/demo/Grano";
import { RecorridoDemo } from "@/components/demo/RecorridoDemo";
import { pasosRecorrido } from "@/components/demo/pasos";
import { ENLACE_CASO_EJEMPLO, RUTA_CASO_EJEMPLO } from "@/core/demo/caso-ejemplo";
import { Boton } from "@/components/ui";
import { ENLACE_ESTADO_PILOTO, FAQ_INICIO, HECHOS_CONFIANZA, TARJETAS_ROL } from "@/content/inicio";
import { NotaNumeroDeColombia } from "@/components/NotaNumeroDeColombia";
import { ParaQueSirve } from "@/components/ParaQueSirve";
import { FAQ_SON_DEL_FUNCIONAMIENTO_PREVISTO } from "@/content/aviso-proyecto";
import { LlamadaDelHeroe } from "./LlamadaDelHeroe";
import { ACCIONES_HEROE, ACCIONES_URGENTES, HECHOS_COMPROBABLES, HEROE, LINEA_EMERGENCIA, PARA_EMPRESAS, SECCION_DEMO } from "./contenido";
import { ComoFunciona } from "./ComoFunciona";
import { MapaDeZonas } from "./dibujos";
import { ANCLA_DEMO, RUTA_EMPRESAS, URL_SPONSORS } from "./enlaces";
import { ENLACE_EN_FRASE, ENLACE_TEXTO, TITULO_SECCION } from "./estilos";
import { ImagenIlustrativa } from "./ImagenIlustrativa";
import { ILUSTRACIONES } from "./imagenes";
import { Capturas, ParaQuienPrograma } from "./Participar";
import { DETALLE, ResumenDetalle } from "./ResumenDetalle";
import { Sumate } from "./Sumate";
import "./vitrina.css";

/**
 * Portada-vitrina (PUENTE_MODO=demo + PUENTE_UI=v2): convierte una visita en prueba de la demo y,
 * después, en apoyo. Primario = apoyar, secundario = probar, terciario = empresas (decisión del dueño:
 * portada de captación; antes el primario era probar).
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
        {/*
         * Tres bloques en el DOM (título, foto, resto) para que en el teléfono la foto salga justo tras
         * el título con UNA sola <img>. Desde `sm` la foto vuelve al final y en `lg` es la segunda columna.
         * Bajo `sm` los márgenes van apretados: a 360×800 la aclaración del apoyo debe verse entera (E2E).
         */}
        <div className="relative mx-auto flex max-w-5xl flex-col px-4 pt-2 pb-6 sm:px-6 sm:py-12 lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-x-10 lg:py-16">
          <div>
            <p className="text-sm font-semibold tracking-wide text-accion">{HEROE.etiqueta}</p>
            <p className="mt-1 text-sm sm:mt-2">
              {LINEA_EMERGENCIA.pregunta}{" "}
              <LlamadaDelHeroe />{" "}
              <NotaNumeroDeColombia />
            </p>
            <ul aria-label="Ayuda urgente" className="m-0 mt-1 grid max-w-sm list-none grid-cols-[3fr_2fr] gap-2 p-0">
              {ACCIONES_URGENTES.map((a) => (
                <li key={a.href}>
                  <Boton
                    href={a.href}
                    variante={a.variante}
                    tamano="grande"
                    anchoCompleto
                    className={a.variante === "primario" ? "text-lg shadow-elev-2" : undefined}
                  >
                    {a.etiqueta}
                  </Boton>
                </li>
              ))}
            </ul>
            <h1 className="font-display mt-2 sm:mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">{HEROE.titulo}</h1>
          </div>
          <ImagenIlustrativa
            imagen={ILUSTRACIONES.entrega}
            sizes="(min-width: 1024px) 450px, calc(100vw - 2rem)"
            prioritaria
            anchoMaximoTelefono={800}
            className="mt-2 sm:order-last sm:mt-6 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0"
            // En el teléfono se recorta (vitrina.css) para que quepa en la primera pantalla.
            claseImagen="vit-foto-heroe"
          />
          <div className="flex flex-col lg:col-start-1 lg:row-start-2">
            {/* En el teléfono va después de los botones (orden visual): así «Apoyar» cabe bajo la foto. */}
            <p className="order-last mt-4 max-w-prose text-base leading-relaxed sm:order-none sm:text-lg">{HEROE.descripcion}</p>
            <div className="mt-2 flex flex-col gap-3 sm:mt-4 sm:flex-row sm:flex-wrap sm:items-start">
              {/* La aclaración va en la misma columna que el botón de dinero: se ven juntos en la primera pantalla. */}
              <div className="sm:w-[17rem]">
                {/* Contorno y no relleno: apoyar no compite con «Pedir ayuda». */}
                <Boton href={URL_SPONSORS} variante="secundario" icono="corazon" rel="noopener noreferrer" anchoCompleto className="sm:min-h-[56px]">
                  {ACCIONES_HEROE.apoyar}
                </Boton>
                <p className="mt-1 text-sm sm:mt-2">
                  {HEROE.aclaracionApoyo}{" "}
                  {/* Enlace dentro de la frase (no de 44 px): así la aclaración entera cabe en la primera pantalla. */}
                  <Link href={HEROE.enlaceAyudar.href} className={`${ENLACE_EN_FRASE} whitespace-nowrap`}>
                    {HEROE.enlaceAyudar.etiqueta}
                  </Link>
                </p>
                <p className="mt-1 text-sm">
                  <Link href={HEROE.enlaceUso.href} className={`${ENLACE_EN_FRASE} inline-flex min-h-6 items-center`}>
                    {HEROE.enlaceUso.etiqueta}
                  </Link>
                </p>
              </div>
              <Boton href={ANCLA_DEMO} variante="secundario" tamano="grande" icono="mapa">
                {ACCIONES_HEROE.probar}
              </Boton>
              <Link href={RUTA_EMPRESAS} className={`${ENLACE_TEXTO} self-center sm:self-start`}>
                {ACCIONES_HEROE.empresas}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        <ParaQueSirve />
      </div>

      <ComoFunciona />

      <div className="mx-auto max-w-3xl px-4 pb-8 sm:px-6">
        <BloqueAppDelSitio />
        <AplicarPaisRecordado soloAlAbrirApp />
      </div>

      <section id="recorrido" aria-labelledby="demo-titulo" className="border-y border-linea-suave bg-hueso">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <h2 id="demo-titulo" className={TITULO_SECCION}>
            {SECCION_DEMO.titulo}
          </h2>
          <p className="mt-2 text-tinta-suave-2">{SECCION_DEMO.aviso}</p>
          <div className="mt-6">
            <RecorridoDemo pasos={pasosRecorrido({ entradaDemoDisponible: true })} />
          </div>
          {/* La vitrina solo existe en modo demo, donde el caso de ejemplo está sembrado. */}
          <p className="mt-3">
            <Link href={RUTA_CASO_EJEMPLO} prefetch={false} className={ENLACE_TEXTO}>
              {ENLACE_CASO_EJEMPLO}
            </Link>
          </p>
          <Capturas />
        </div>
      </section>

      <Sumate />

      <section aria-labelledby="confianza" className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="confianza" className={TITULO_SECCION}>
            Por qué puedes confiar
          </h2>
          <MapaDeZonas className="h-auto w-36" />
        </div>
        <ul className="mt-6 divide-y divide-linea-suave border-y border-linea-suave">
          {HECHOS_CONFIANZA.map((h) => (
            <li key={h.titulo} className="grid gap-1 py-4 sm:grid-cols-[1fr_2fr] sm:gap-6">
              <h3 className="font-bold">{h.titulo}</h3>
              <p className="text-tinta-suave-2">{h.descripcion}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex flex-wrap gap-x-6">
          {HECHOS_COMPROBABLES.map((h) => (
            <a key={h.titulo} href={h.href} rel="noopener noreferrer" className={ENLACE_TEXTO}>
              {h.etiquetaEnlace}
            </a>
          ))}
        </p>
        <details className={DETALLE}>
          <ResumenDetalle>Ver detalle de licencia y pruebas</ResumenDetalle>
          <dl className="mt-2 space-y-3">
            {HECHOS_COMPROBABLES.map((h) => (
              <div key={h.titulo}>
                <dt className="font-bold">{h.titulo}</dt>
                <dd className="m-0 text-tinta-suave-2">{h.descripcion}</dd>
              </div>
            ))}
          </dl>
        </details>
        <p className="mt-2">
          <Link href={ENLACE_ESTADO_PILOTO} className={ENLACE_TEXTO}>
            Qué falta antes de recibir casos reales
          </Link>
        </p>
      </section>

      <section aria-labelledby="para-quien" className="border-t border-linea-suave">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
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
        </div>
      </section>

      <ParaQuienPrograma />

      <section aria-labelledby="dudas" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <h2 id="dudas" className={TITULO_SECCION}>
          Dudas frecuentes
        </h2>
        <AvisoLineasDeColombia />
        <p className="mt-3 font-semibold">{FAQ_SON_DEL_FUNCIONAMIENTO_PREVISTO}</p>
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
