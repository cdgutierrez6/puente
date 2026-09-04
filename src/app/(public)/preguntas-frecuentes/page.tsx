import type { Metadata } from "next";
import { FAQ } from "@/content/informacion";

export const metadata: Metadata = {
  title: "Preguntas frecuentes · Puente",
  description: "Dudas comunes sobre pedir ayuda, privacidad y coordinación en Puente.",
};

export default function FaqPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Preguntas frecuentes</h1>
      <div className="mt-6 space-y-3">
        {FAQ.map((f, i) => (
          <details key={i} className="rounded-lg border p-4">
            <summary className="cursor-pointer font-semibold">{f.q}</summary>
            <p className="mt-2 text-gray-700">{f.a}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
