import type { Metadata } from "next";
import { TRANSPARENCIA } from "@/content/informacion";

export const metadata: Metadata = {
  title: "Privacidad y confianza · Puente",
  description: "Cómo Puente protege los datos de las víctimas (Ley 1581 de 2012).",
};

export default function ConfianzaPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-3xl font-bold">Privacidad y confianza</h1>
      <div className="mt-6 space-y-4 text-gray-800">
        {TRANSPARENCIA.split("\n\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {[
          ["🔒 Contacto privado", "Tu teléfono y dirección solo los ve un coordinador verificado que reclama tu caso — y cada acceso queda auditado."],
          ["🗺️ Mapa sin identidad", "El mapa público muestra zonas agregadas (k-anonimato), nunca tu ubicación exacta ni tu nombre."],
          ["⚖️ Solo para tu ayuda", "No vendemos datos ni los usamos para otro fin. Puedes pedir que los borremos."],
          ["📊 Zonas con datos oficiales", "El análisis por zona usa DANE, SGC y UNGRD — nunca perfiles de personas ni rastreo de individuos."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl border p-4">
            <p className="font-semibold">{t}</p>
            <p className="mt-1 text-sm text-gray-600">{d}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
