import { AvisoLineasDeColombia } from "@/components/AvisoLineasDeColombia";
import type { Metadata } from "next";
import { FAQ } from "@/content/informacion";

export const metadata: Metadata = {
  title: "Preguntas frecuentes · Puente",
  description: "Dudas comunes sobre pedir ayuda, privacidad y coordinación en Puente.",
};

export default function FaqPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Preguntas frecuentes</h1>
      <AvisoLineasDeColombia />
      <div className="mt-6 space-y-3">
        {FAQ.map((f, i) => (
          <details key={i} className="rounded-lg border p-4">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{f.q}</summary>
            <p className="mt-2 text-gray-700">{f.a}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
