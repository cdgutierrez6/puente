import Link from "next/link";

/**
 * Home de Puente. Orientada a la acción, alto contraste, mobile-first: en una emergencia el
 * camino a "pedir ayuda" debe ser inmediato. Sin dependencias pesadas ni animación bloqueante.
 */
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col px-6 py-12">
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

        <p className="mt-6 text-sm text-gray-600">
          ¿Eres voluntario o coordinas ayuda?{" "}
          <Link href="/ingresar" className="font-semibold text-red-600 underline">
            Ingresa al panel
          </Link>
          .
        </p>
      </div>

      <footer className="mt-10 border-t pt-6 text-xs text-gray-500">
        <p>
          Tus datos se usan solo para coordinar esta ayuda (Ley 1581 de 2012). El contacto de las
          víctimas nunca es público. Datos geográficos: DANE. Sismos: SGC.
        </p>
      </footer>
    </main>
  );
}
