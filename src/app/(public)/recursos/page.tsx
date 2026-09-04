import type { Metadata } from "next";
import { LINEAS_EMERGENCIA, RECURSOS, GUIA_SEGURIDAD } from "@/content/informacion";

export const metadata: Metadata = {
  title: "Recursos y emergencias · Puente",
  description: "Líneas oficiales de emergencia en Colombia y guía de seguridad ante un sismo.",
};

export default function RecursosPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-bold">Recursos y emergencias</h1>
      <p className="mt-2 text-gray-700">
        Si hay riesgo para la vida, llama <strong>primero</strong> a estas líneas oficiales. Puente
        coordina ayuda, no reemplaza al 123.
      </p>

      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        {LINEAS_EMERGENCIA.map((l) => (
          <a
            key={l.numero}
            href={`tel:${l.numero}`}
            className={`block rounded-xl border p-4 hover:bg-gray-50 ${l.esEmergencia ? "border-red-300" : "border-gray-300"}`}
          >
            <div className="flex items-baseline justify-between">
              <span className="font-semibold">{l.nombre}</span>
              <span className={`font-mono text-lg font-bold ${l.esEmergencia ? "text-red-600" : "text-gray-700"}`}>
                {l.numero}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-600">{l.descripcion}</p>
          </a>
        ))}
      </section>

      <h2 className="mt-10 text-xl font-bold">Qué hace cada entidad</h2>
      <div className="mt-4 space-y-4">
        {RECURSOS.map((r) => (
          <details key={r.titulo} className="rounded-lg border p-4">
            <summary className="cursor-pointer font-semibold">{r.titulo}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
              {r.items.map((i, k) => (
                <li key={k}>{i}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-bold">Guía de seguridad ante un sismo</h2>
      <p className="mt-1 text-sm text-gray-600">Qué hacer mientras llega la ayuda.</p>
      <div className="mt-4 space-y-4">
        {GUIA_SEGURIDAD.map((g) => (
          <details key={g.categoria} className="rounded-lg border p-4">
            <summary className="cursor-pointer font-semibold">{g.categoria}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
              {g.consejos.map((c, k) => (
                <li key={k}>{c}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </main>
  );
}
