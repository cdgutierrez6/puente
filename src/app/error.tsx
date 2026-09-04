"use client";

/**
 * Límite de error global. No muestra el detalle interno al usuario (solo un mensaje genérico
 * y un reintento). El detalle real queda en los logs del servidor.
 */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-bold">Algo salió mal</h1>
      <p className="mt-2 text-gray-700">
        Ocurrió un error inesperado. Puedes intentar de nuevo; si el problema persiste, vuelve más tarde.
      </p>
      <p className="mt-4 rounded-lg bg-red-700 px-4 py-3 text-sm font-semibold text-white">
        ¿Riesgo para la vida ahora?{" "}
        <a href="tel:123" className="underline">
          Llama al 123
        </a>
        .
      </p>
      <button
        onClick={reset}
        className="mt-6 rounded-lg bg-gray-900 px-5 py-3 font-semibold text-white"
      >
        Reintentar
      </button>
    </main>
  );
}
