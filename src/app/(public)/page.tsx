import Link from "next/link";

/**
 * Home de Puente. Orientada a la acción, alto contraste, mobile-first: en una emergencia el
 * camino a "pedir ayuda" debe ser inmediato. Las bandas de seguridad y el footer los pone el layout.
 */
export default function Home() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col px-6 py-12">
      <div className="flex flex-1 flex-col justify-center">
        <p className="text-sm font-semibold tracking-wide text-red-600">PUENTE</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
          Ayuda que llega a quien la necesita.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-gray-700">
          Coordinación de auxilio ante desastres en Colombia. Conectamos solicitudes de ayuda con
          las personas y colectivos que pueden resolverlas — rápido y con la privacidad de las
          víctimas como prioridad.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/solicitar"
            className="rounded-xl bg-red-600 px-6 py-4 text-center text-lg font-semibold text-white hover:bg-red-700"
          >
            🆘 Pedir ayuda
          </Link>
          <Link
            href="/mapa"
            className="rounded-xl border-2 border-gray-900 px-6 py-4 text-center text-lg font-semibold hover:bg-gray-50"
          >
            🗺️ Ver el mapa
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
          <Link href="/recursos" className="font-semibold text-red-600 underline">
            Recursos y líneas de emergencia
          </Link>
          <Link href="/ayudar" className="font-medium hover:underline">
            Quiero ayudar
          </Link>
          <Link href="/ingresar" className="font-medium hover:underline">
            Soy coordinador
          </Link>
        </div>
      </div>
    </main>
  );
}
