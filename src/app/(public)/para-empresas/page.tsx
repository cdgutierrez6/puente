import type { Metadata } from "next";
import Link from "@/components/shell-v2/EnlaceConPais";
import { AvisoLineasDeColombia } from "@/components/AvisoLineasDeColombia";
import { ContactoPrivado } from "@/components/ContactoPrivado";
import { TextoConNumeroLocal } from "@/components/TextoConNumeroLocal";
import { Aviso, Boton } from "@/components/ui";
import { PUNTOS_PILOTO } from "@/content/estado-piloto";
import {
  APOYO_EMPRESAS,
  APOYO_NO_DA_ACCESO,
  AVISO_HIPOTESIS,
  CAMINOS_PRUEBA,
  CASOS_SECTOR,
  CONTACTO,
  ENCABEZADO,
  ENLACES_CIERRE,
  ETIQUETA_ESTADO_CAMINO,
  PASOS_EVALUACION,
  QUE_NO_ES,
  ROTULO_HIPOTESIS,
  SEGURIDAD,
  type DestinoPaso,
} from "@/content/empresas";
import { ALIARSE, CONTACTO_PRIVADO, CONTRIBUIR } from "@/content/participar";
import { esModoDemo } from "@/lib/modo";

export const metadata: Metadata = {
  title: "Prueba Puente en tu organización · Puente",
  description:
    "Evalúa Puente en una hora: sitio con datos ficticios, entorno de prueba o instalación propia. Código abierto, sin datos reales y con el estado de seguridad a la vista.",
  alternates: { canonical: "/para-empresas" },
};

// Todos sus enlaces van solos en su línea (no dentro de una frase): 44 px de alto para el dedo.
const CLASE_ENLACE = "inline-flex min-h-11 items-center font-semibold text-[var(--color-accion,#0b5563)] underline underline-offset-2";

/**
 * Enlace a un destino del contenido. Los externos abren en pestaña nueva (con `noopener`);
 * los de /demo se omiten fuera del modo demo, donde esa ruta responde 404.
 */
function EnlaceDestino({ destino, children }: { destino: DestinoPaso; children: string }) {
  if (destino.tipo === "externo") {
    return (
      <a href={destino.url} target="_blank" rel="noopener noreferrer" className={CLASE_ENLACE}>
        {children}
        <span className="sr-only"> (se abre en una pestaña nueva)</span>
      </a>
    );
  }
  if (destino.soloDemo && !esModoDemo()) return null;
  return (
    <Link href={destino.ruta} className={CLASE_ENLACE}>
      {children}
    </Link>
  );
}

export default function ParaEmpresasPage() {
  const puntosListos = PUNTOS_PILOTO.filter((p) => p.estado === "listo").length;

  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 space-y-12 px-4 py-10 sm:px-6">
      <header className="space-y-4">
        <h1 className="text-3xl font-bold sm:text-4xl">{ENCABEZADO.titulo}</h1>
        <p className="text-lg text-gray-800">{ENCABEZADO.bajada}</p>
        <AvisoLineasDeColombia />
        <div className="flex flex-wrap gap-3">
          {esModoDemo() ? (
            <Boton href="/demo" variante="primario">
              Recorrer el proyecto
            </Boton>
          ) : null}
          <Boton href="#contacto" variante="secundario">
            Hablar con nosotros
          </Boton>
          <Boton href={ENLACES_CIERRE.codigo.url} variante="fantasma" target="_blank" rel="noopener noreferrer">
            Ver el código
          </Boton>
        </div>
      </header>

      <section aria-labelledby="que-no-es" className="space-y-3">
        <h2 id="que-no-es" className="text-2xl font-bold">
          Qué es y qué no es
        </h2>
        <Aviso variante="aviso" titulo="Léelo antes de seguir">
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {QUE_NO_ES.map((t) => (
              <li key={t}>
                <TextoConNumeroLocal texto={t} />
              </li>
            ))}
          </ul>
        </Aviso>
      </section>

      <section aria-labelledby="evalua" className="space-y-4">
        <h2 id="evalua" className="text-2xl font-bold">
          Evalúa Puente en 1 hora
        </h2>
        <ol className="space-y-3">
          {PASOS_EVALUACION.map((p, i) => (
            <li key={p.id} className="rounded-[16px] border border-gray-200 bg-white p-4">
              <p className="text-sm font-bold text-gray-700">
                Paso {i + 1} · {p.minutos} min
              </p>
              <h3 className="mt-1 text-lg font-semibold">{p.titulo}</h3>
              <p className="mt-1 text-gray-800">{p.detalle}</p>
              <p className="mt-2">
                <EnlaceDestino destino={p.destino}>{p.accion}</EnlaceDestino>
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="formas" className="space-y-4">
        <h2 id="formas" className="text-2xl font-bold">
          Tres formas de probarlo
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {CAMINOS_PRUEBA.map((c) => (
            <li key={c.id} className="flex flex-col rounded-[16px] border border-gray-200 bg-white p-4">
              <h3 className="text-lg font-semibold">{c.titulo}</h3>
              <p className="mt-1 text-gray-800">{c.paraQuien}</p>
              <p className="mt-1 text-sm text-gray-700">{c.detalle}</p>
              <p className="mt-2 text-sm font-bold text-gray-900">Estado: {ETIQUETA_ESTADO_CAMINO[c.estado]}</p>
              <p className="mt-auto pt-3">
                <EnlaceDestino destino={c.enlace.destino}>{c.enlace.texto}</EnlaceDestino>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="seguridad" className="space-y-3">
        <h2 id="seguridad" className="text-2xl font-bold">
          Seguridad y privacidad
        </h2>
        <p className="text-gray-800">{SEGURIDAD.introduccion}</p>
        <p className="text-gray-800">
          De los {PUNTOS_PILOTO.length} puntos que revisamos antes de recibir casos reales, {puntosListos} están
          listos. El detalle de cada uno está en la página de confianza.
        </p>
        <p className="text-gray-800">{SEGURIDAD.capacidad}</p>
        <ul className="list-disc space-y-1 pl-5">
          {SEGURIDAD.enlaces.map((e) => (
            <li key={e.texto}>
              <EnlaceDestino destino={e.destino}>{e.texto}</EnlaceDestino>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sectores" className="space-y-4">
        <h2 id="sectores" className="text-2xl font-bold">
          Para quién podría servir
        </h2>
        <Aviso variante="info" titulo={ROTULO_HIPOTESIS}>
          {AVISO_HIPOTESIS}
        </Aviso>
        <ul className="space-y-3">
          {CASOS_SECTOR.map((c) => (
            <li key={c.id} className="rounded-[16px] border border-dashed border-gray-400 bg-white p-4">
              <p className="text-sm font-bold text-gray-700">{ROTULO_HIPOTESIS}</p>
              <h3 className="mt-1 text-lg font-semibold">{c.sector}</h3>
              <dl className="mt-2 space-y-1 text-gray-800">
                <div>
                  <dt className="inline font-semibold">Lo que suponemos: </dt>
                  <dd className="inline">{c.problemaSupuesto}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Para qué serviría: </dt>
                  <dd className="inline">{c.usoSupuesto}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Qué la descartaría: </dt>
                  <dd className="inline">{c.paraDescartarla}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="apoyo" className="space-y-3">
        <h2 id="apoyo" className="text-2xl font-bold">
          Cómo puede ayudar una empresa
        </h2>
        <p className="text-gray-800">{APOYO_EMPRESAS.introduccion}</p>
        <Aviso variante="aviso" titulo="Lo que el patrocinio no da">
          {APOYO_NO_DA_ACCESO}
        </Aviso>
        <p>
          <Link href={APOYO_EMPRESAS.enlace.ruta} className={CLASE_ENLACE}>
            {APOYO_EMPRESAS.enlace.texto}
          </Link>
        </p>
        <p className="font-semibold">También puedes ayudar sin dinero:</p>
        <ul className="list-disc space-y-1 pl-5 text-gray-800">
          {APOYO_EMPRESAS.sinDinero.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section id="aliarse" aria-labelledby="titulo-aliarse" className="scroll-mt-20 space-y-3">
        <h2 id="titulo-aliarse" className="text-2xl font-bold">
          {ALIARSE.titulo}
        </h2>
        <p className="text-gray-800">{ALIARSE.introduccion}</p>
        <ul className="list-disc space-y-1 pl-5 text-gray-800">
          {ALIARSE.formas.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="text-gray-800">{ALIARSE.limites}</p>
      </section>

      <section aria-labelledby="titulo-contribuir" className="space-y-3">
        <h2 id="titulo-contribuir" className="text-2xl font-bold">
          {CONTRIBUIR.titulo}
        </h2>
        <p className="text-gray-800">{CONTRIBUIR.introduccion}</p>
        <ul>
          {CONTRIBUIR.enlaces.map((e) => (
            <li key={e.url}>
              <a href={e.url} target="_blank" rel="noopener noreferrer" className={CLASE_ENLACE}>
                {e.texto}
                <span className="sr-only"> (se abre en una pestaña nueva)</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section id="contacto" aria-labelledby="titulo-contacto" className="scroll-mt-20 space-y-3">
        <h2 id="titulo-contacto" className="text-2xl font-bold">
          {CONTACTO.titulo}
        </h2>
        <p className="text-gray-800">{CONTACTO.texto}</p>
        <p>
          <Boton href={CONTACTO.enlace.url} target="_blank" rel="noopener noreferrer">
            {CONTACTO.enlace.texto}
          </Boton>
        </p>
        <p className="text-sm text-gray-700">{CONTACTO.provisional}</p>
        <ContactoPrivado canal={CONTACTO_PRIVADO} sinCanal={CONTACTO.sinCanalPrivado} clase={CLASE_ENLACE} />
        <h3 className="text-lg font-semibold">{CONTACTO.tituloComoEscribir}</h3>
        <ol className="list-decimal space-y-1 pl-5 text-gray-800">
          {CONTACTO.comoEscribir.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <h3 className="text-lg font-semibold">{CONTACTO.tituloOtrasVias}</h3>
        <ul className="list-disc space-y-1 pl-5">
          {CONTACTO.otrasVias.map((v) => (
            <li key={v.texto}>
              <EnlaceDestino destino={v.destino}>{v.texto}</EnlaceDestino>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          <a href={ENLACES_CIERRE.pruebas.url} target="_blank" rel="noopener noreferrer" className={CLASE_ENLACE}>
            {ENLACES_CIERRE.pruebas.texto}
          </a>
        </p>
      </section>
    </main>
  );
}
