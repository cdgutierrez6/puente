import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import type { Metadata } from "next";
import Link from "@/components/shell-v2/EnlaceConPais";

export const metadata: Metadata = { title: "Página no encontrada · Puente" };

/**
 * 404. Vive fuera de los layouts públicos, así que lleva su propio 123: quien llega aquí por un
 * enlace roto puede estar en una emergencia y no debe toparse con un callejón sin salida.
 */
export default function NotFound() {
  return (
    <main id="contenido" className="mx-auto flex min-h-[70vh] max-w-md flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <h1 className="text-2xl font-bold">Página no encontrada</h1>
      <p className="mt-2 text-gray-700">La página que buscas no existe o cambió de lugar.</p>

      <p className="mt-6 rounded-control bg-red-700 px-4 py-3 text-sm font-semibold text-white">
        ¿Riesgo para la vida ahora?{" "}
        Llama al <EnlaceEmergenciaDelLugar className="inline-block min-h-6 underline" />.
      </p>

      <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/"
          className="flex shrink-0 items-center justify-center whitespace-nowrap rounded-control bg-marca px-5 py-3 font-semibold text-white hover:bg-marca-oscuro"
        >
          Ir al inicio
        </Link>
        <Link
          href="/recursos"
          className="flex items-center justify-center rounded-control border-2 border-gray-900 px-5 py-3 font-semibold hover:bg-gray-50"
        >
          Recursos y líneas de emergencia
        </Link>
      </div>
    </main>
  );
}
