import { AplicarPaisRecordado } from "@/components/app-instalada/AplicarPaisRecordado";
import { BloqueAppDelSitio } from "@/components/app-instalada/BloqueAppDelSitio";
import { AvisoLineasDeColombia } from "@/components/AvisoLineasDeColombia";
import Link from "@/components/shell-v2/EnlaceConPais";
import { Grano } from "@/components/demo/Grano";
import { RecorridoDemo } from "@/components/demo/RecorridoDemo";
import { pasosRecorrido } from "@/components/demo/pasos";
import {
  comoFunciona,
  ENLACE_ESTADO_PILOTO,
  FAQ_INICIO,
  HECHOS_CONFIANZA,
  respuestaDirecta,
  TARJETAS_ROL,
} from "@/content/inicio";
import { PortadaVitrina } from "@/components/vitrina/PortadaVitrina";
import { elegirPortada } from "@/components/vitrina/elegir-portada";
import { esModoDemo } from "@/lib/modo";
import { ParaQueSirve } from "@/components/ParaQueSirve";
import { FAQ_SON_DEL_FUNCIONAMIENTO_PREVISTO } from "@/content/aviso-proyecto";
import { esUiV2 } from "@/lib/ui-version";

/**
 * Home de Puente. Dirección: calma y claridad (es una herramienta de emergencia, no una pieza
 * de marca): un solo acento (el rojo de marca), profundidad por elevación y un grano sutil, y
 * ningún movimiento que compita con la lectura. Orden: qué es → recorrido → cómo funciona →
 * por qué confiar → a quién sirve → dudas. Las bandas y el footer los pone el layout.
 */
export default function Home() {
  const demo = esModoDemo();
  // La vitrina solo sale en demo con el rediseño activo; en piloto/producción, o con v1, la
  // portada de siempre (la de la persona afectada) queda intacta.
  if (elegirPortada({ demo, uiV2: esUiV2() }) === "vitrina") return <PortadaVitrina />;

  return (
    <main id="contenido" className="flex-1">
      <section className="relative isolate overflow-hidden border-b border-gray-200 bg-gray-50">
        <Grano />
        <div className="relative mx-auto grid max-w-5xl gap-10 px-4 py-6 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-center lg:py-20">
          <div>
            <p className="text-sm font-semibold tracking-wide text-marca">PUENTE</p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
              Ayuda que llega a quien la necesita.
            </h1>
            <p className="mt-4 max-w-prose text-base leading-relaxed sm:mt-5 sm:text-lg text-gray-800">{respuestaDirecta(demo)}</p>
            {demo && <ParaQueSirve />}

            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
              <Link
                href="/solicitar"
                className="rounded-xl bg-red-600 px-6 py-4 text-center text-lg font-semibold text-white shadow-elev-2 hover:bg-red-700"
              >
                🆘 Pedir ayuda
              </Link>
              <Link
                href="/mapa"
                className="rounded-xl border-2 border-gray-900 bg-white px-6 py-4 text-center text-lg font-semibold hover:bg-gray-50"
              >
                🗺️ Ver el mapa
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-2 gap-y-1 text-sm text-gray-700">
              <Link href="/recursos" className="inline-flex min-h-11 items-center font-semibold text-marca underline">
                Recursos y líneas de emergencia
              </Link>
              <Link href="/ayudar" className="inline-flex min-h-11 items-center px-2 font-medium hover:underline">
                Quiero ayudar
              </Link>
              <Link href="/ingresar" className="inline-flex min-h-11 items-center px-2 font-medium hover:underline">
                Soy coordinador
              </Link>
            </div>
          </div>

          <ArcoDePuente />
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
        <BloqueAppDelSitio />
        <AplicarPaisRecordado soloAlAbrirApp />
      </div>

      {demo && (
        <section id="recorrido" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <RecorridoDemo pasos={pasosRecorrido({ entradaDemoDisponible: demo })} />
        </section>
      )}

      <section aria-labelledby="como-funciona" className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <h2 id="como-funciona" className="text-2xl font-bold tracking-tight sm:text-3xl">
          Cómo funciona
        </h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-3">
          {comoFunciona(demo).map((paso, i) => (
            <li key={paso.titulo} className={i === 1 ? "sm:mt-8" : i === 2 ? "sm:mt-16" : ""}>
              <span aria-hidden="true" className="text-5xl font-extrabold leading-none text-gray-300">
                {i + 1}
              </span>
              <h3 className="mt-2 text-lg font-bold">{paso.titulo}</h3>
              <p className="mt-1 text-gray-700">{paso.descripcion}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="confianza" className="border-y border-gray-200 bg-gray-50">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <h2 id="confianza" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Por qué puedes confiar
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {HECHOS_CONFIANZA.map((h) => (
              <li key={h.titulo} className="rounded-tarjeta border border-gray-200 bg-white p-5 shadow-elev-1">
                <h3 className="font-bold">{h.titulo}</h3>
                <p className="mt-1 text-gray-700">{h.descripcion}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6">
            <Link href={ENLACE_ESTADO_PILOTO} className="inline-flex min-h-11 items-center font-semibold text-marca underline">
              Qué falta antes de recibir casos reales
            </Link>
          </p>
        </div>
      </section>

      <section aria-labelledby="quien-eres" className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <h2 id="quien-eres" className="text-2xl font-bold tracking-tight sm:text-3xl">
          ¿Cuál es tu caso?
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">
          {TARJETAS_ROL.map((t) => (
            <li key={t.clave} className="flex flex-col rounded-tarjeta border border-gray-200 bg-white p-5 shadow-elev-2">
              <h3 className="text-lg font-bold">{t.titulo}</h3>
              <p className="mt-1 flex-1 text-gray-700">{t.descripcion}</p>
              <Link
                href={t.href}
                className="mt-5 inline-flex min-h-12 items-center justify-center rounded-control bg-gray-900 px-5 text-base font-semibold text-white hover:bg-black"
              >
                {t.etiquetaCta}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="dudas" className="mx-auto max-w-3xl px-4 pb-14 sm:px-6">
        <h2 id="dudas" className="text-2xl font-bold tracking-tight sm:text-3xl">
          Dudas frecuentes
        </h2>
        <AvisoLineasDeColombia />
        {demo && <p className="mt-3 text-base font-semibold">{FAQ_SON_DEL_FUNCIONAMIENTO_PREVISTO}</p>}
        <div className="mt-6 space-y-3">
          {FAQ_INICIO.map((f) => (
            <details key={f.q} className="rounded-control border border-gray-200 bg-white p-4">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{f.q}</summary>
              <p className="mt-2 text-gray-700">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-4">
          <Link href="/preguntas-frecuentes" className="inline-flex min-h-11 items-center font-semibold text-marca underline">
            Ver todas las preguntas
          </Link>
        </p>
      </section>
    </main>
  );
}

/** Ilustración decorativa: un arco de puente sobre un tablero. Sin información que un lector deba oír. */
function ArcoDePuente() {
  return (
    <div aria-hidden="true" className="hidden justify-self-end lg:block">
      <svg viewBox="0 0 320 240" className="h-auto w-full max-w-sm drop-shadow-sm" fill="none">
        <path d="M20 170h280" className="text-gray-900" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        <path d="M40 170c0-70 55-110 120-110s120 40 120 110" stroke="#b91c1c" strokeWidth="8" strokeLinecap="round" />
        {[80, 120, 160, 200, 240].map((x) => (
          <path key={x} d={`M${x} 170V${x === 160 ? 62 : x === 120 || x === 200 ? 70 : 92}`} stroke="#9ca3af" strokeWidth="3" strokeLinecap="round" />
        ))}
        <path d="M20 200h280" stroke="#d1d5db" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
      </svg>
    </div>
  );
}
