import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import type { Metadata } from "next";
import Link from "@/components/shell-v2/EnlaceConPais";
import { ListaHojaDeRuta } from "./ListaHojaDeRuta";

export const metadata: Metadata = {
  title: "Hoja de ruta · Puente",
  description:
    "Qué está hecho, qué está en curso y qué todavía no existe en Puente, con el enlace a la evidencia de cada punto.",
  alternates: { canonical: "/hoja-de-ruta" },
};

export default function HojaDeRutaPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Hoja de ruta</h1>
      <div className="mt-4 space-y-3 text-gray-800">
        <p>
          Aquí está lo que Puente hace hoy y lo que todavía no existe, tal como está. Cada punto lleva el
          enlace a su evidencia: un archivo del código, una prueba o un documento que puedes abrir y
          comprobar.
        </p>
        <p>
          «Hecho en la demo» quiere decir que está en el código y tiene pruebas automáticas.{" "}
          <strong>No quiere decir que se haya probado con personas reales</strong>: esta versión es una
          demostración con datos de ejemplo y no atiende emergencias. Ante un peligro, llama al{" "}
          <EnlaceEmergenciaDelLugar className="underline" />.
        </p>
        <p className="text-sm text-gray-700">
          No ponemos fechas de entrega: preferimos no prometer lo que no controlamos. Los enlaces apuntan a
          la rama principal del repositorio; un archivo que aún no se haya fusionado allí puede no abrir hasta
          que se fusione.
        </p>
      </div>

      <ListaHojaDeRuta />

      <p className="mt-10 text-sm text-gray-700">
        ¿Quieres ver cómo vamos con las cifras? Mira la página de{" "}
        <Link href="/transparencia" className="underline underline-offset-2">
          transparencia
        </Link>
        , donde «todavía no se ha medido» es una respuesta válida.
      </p>
    </main>
  );
}
