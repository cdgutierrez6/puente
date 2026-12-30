import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import type { Metadata } from "next";
import Link from "@/components/shell-v2/EnlaceConPais";
import { URL_REPOSITORIO, urlEvidencia } from "@/content/hoja-de-ruta";
import { ETIQUETA_ESTADO_METRICA, METRICAS, type Metrica } from "./metricas";

export const metadata: Metadata = {
  title: "Transparencia · Puente",
  description:
    "Las cifras de Puente, medidas con honestidad: lo que se midió, con su fuente y su fecha, y lo que todavía no se ha medido.",
  alternates: { canonical: "/transparencia" },
};

/**
 * El estado no se comunica solo con color (WCAG 1.4.1): palabra + símbolo. Sin rojo: el rojo
 * es solo para emergencia.
 */
const CLASE_ESTADO: Record<Metrica["estado"], string> = {
  medido: "border-green-800 bg-green-50 text-green-900",
  "no-medido": "border-amber-800 bg-amber-50 text-amber-950",
  "no-existe": "border-gray-700 bg-gray-100 text-gray-900",
};
const SIMBOLO_ESTADO: Record<Metrica["estado"], string> = { medido: "✓", "no-medido": "◐", "no-existe": "○" };

function EnlaceFuente({ ruta }: { ruta: string }) {
  return (
    <a href={urlEvidencia(ruta)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
      <code>{ruta}</code>
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  );
}

export default function TransparenciaPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Transparencia</h1>
      <div className="mt-4 space-y-3 text-gray-800">
        <p>
          Esta página dice lo que sabemos de Puente y lo que no. Cada cifra trae su fuente y su fecha. Si
          algo no se ha medido, lo decimos: «todavía no se ha medido» es una respuesta válida, y preferimos
          eso a un número que no podamos respaldar.
        </p>
        <p>
          <strong>Hoy no hay datos de personas reales.</strong> El sitio público funciona sin datos reales: sus
          casos son ficticios y no cuentan como actividad. Puente no es un servicio de emergencias; ante un
          peligro, llama al <EnlaceEmergenciaDelLugar className="underline" />.
        </p>
      </div>

      <ul className="mt-8 space-y-3">
        {METRICAS.map((m) => (
          <li key={m.id} id={m.id} className="rounded-control border border-gray-200 bg-white p-4 shadow-elev-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{m.etiqueta}</h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${CLASE_ESTADO[m.estado]}`}
              >
                <span aria-hidden="true">{SIMBOLO_ESTADO[m.estado]}</span>
                {ETIQUETA_ESTADO_METRICA[m.estado]}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-600">{m.pregunta}</p>

            {m.estado === "medido" ? (
              <>
                <p className="mt-2 text-gray-900">{m.valor}</p>
                <p className="mt-2 text-sm text-gray-700">
                  <span className="font-semibold">Dato de {m.naturaleza === "real" ? "uso real" : "ejemplo"}</span>
                  {" · "}Medido el <time dateTime={m.fecha}>{m.fecha}</time>
                  {" · "}Fuente: <EnlaceFuente ruta={m.fuente} />
                </p>
                <p className="mt-2 text-sm text-gray-700">
                  <span className="font-semibold">Lo que esta cifra no demuestra: </span>
                  {m.limite}
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 text-gray-900">{m.motivo}</p>
                <p className="mt-2 text-sm text-gray-700">
                  Fuente: <EnlaceFuente ruta={m.fuente} />
                </p>
              </>
            )}
          </li>
        ))}
      </ul>

      <section aria-labelledby="como-leer" className="mt-10 text-gray-800">
        <h2 id="como-leer" className="text-2xl font-bold">
          Cómo leer esta página
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <strong>Medido:</strong> hay un resultado, con fecha y un archivo donde comprobarlo.
          </li>
          <li>
            <strong>No medido todavía:</strong> la función existe, pero nadie la ha medido. No publicamos
            estimaciones.
          </li>
          <li>
            <strong>La función no existe todavía:</strong> no hay nada que medir. Puedes ver qué viene en la{" "}
            <Link href="/hoja-de-ruta" className="underline underline-offset-2">
              hoja de ruta
            </Link>
            .
          </li>
        </ul>
        <p className="mt-4 text-sm text-gray-700">
          El código es abierto: puedes revisar todo en el{" "}
          <a href={URL_REPOSITORIO} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            repositorio
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
          . También puedes leer cómo protegemos los datos en{" "}
          <Link href="/confianza" className="underline underline-offset-2">
            privacidad y confianza
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
