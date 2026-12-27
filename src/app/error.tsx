"use client";

import { useEffect } from "react";
import Link from "@/components/shell-v2/EnlaceConPais";

/**
 * Límite de error global. No muestra el detalle interno al usuario (solo un mensaje genérico
 * y un reintento). El `digest` identifica el fallo en los logs del servidor sin exponerlo.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[error-boundary]", error.digest ?? "sin-digest");
  }, [error]);

  return (
    <main id="contenido" className="mx-auto flex min-h-[70vh] max-w-md flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <h1 className="text-2xl font-bold">Algo salió mal</h1>
      <p className="mt-2 text-gray-700">
        Ocurrió un error inesperado. Puedes intentar de nuevo; si el problema persiste, vuelve más tarde.
      </p>
      <p role="alert" className="mt-4 rounded-control bg-red-700 px-4 py-3 text-sm font-semibold text-white">
        ¿Riesgo para la vida ahora?{" "}
        <a href="tel:123" className="inline-block min-h-6 underline">
          Llama al 123 en Colombia
        </a>
        .
      </p>
      <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          onClick={reset}
          className="rounded-control bg-gray-900 px-5 py-3 font-semibold text-white hover:bg-gray-800"
        >
          Reintentar
        </button>
        <Link
          href="/recursos"
          className="rounded-control border-2 border-gray-900 px-5 py-3 font-semibold hover:bg-gray-50"
        >
          Recursos y líneas de emergencia
        </Link>
      </div>
      {error.digest && <p className="mt-6 text-xs text-gray-500">Código de error: {error.digest}</p>}
    </main>
  );
}
