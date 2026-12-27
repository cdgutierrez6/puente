import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import type { Metadata } from "next";
import { AvisoLineasDeColombia } from "@/components/AvisoLineasDeColombia";
import { LINEAS_EMERGENCIA, RECURSOS, GUIA_SEGURIDAD } from "@/content/informacion";
import { SelectorAmenaza } from "@/components/guias/SelectorAmenaza";
import { AvisoGuiaSinFirma } from "@/components/guias/AvisoGuiaSinFirma";
import EnlaceConPais from "@/components/shell-v2/EnlaceConPais";
import { esUiV2 } from "@/lib/ui-version";

export const metadata: Metadata = {
  title: "Recursos y emergencias · Puente",
  description: "Líneas oficiales de emergencia en Colombia y guía de seguridad ante un sismo.",
};

export default function RecursosPage() {
  // REGLA #6.0: lo añadido en la Ronda 3 (selector de amenazas y su ancla) es visible SOLO con
  // PUENTE_UI=v2. Con v1 la página es la de antes, salvo los avisos de seguridad (guía sin firma de un
  // experto y «son de Colombia» junto a ella), que salen siempre; lo fija __tests__/ui-version.test.ts.
  const v2 = esUiV2();
  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Recursos y emergencias</h1>
      <p className="mt-2 text-gray-700">
        Si hay riesgo para la vida, llama <strong>primero</strong> a una línea de{" "}
        <strong>emergencia</strong> (marcadas abajo). Puente coordina ayuda, no reemplaza al <EnlaceEmergenciaDelLugar className="underline" />.
      </p>
      <AvisoLineasDeColombia que="lista" />

      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        {[...LINEAS_EMERGENCIA]
          .sort((a, b) => Number(b.esEmergencia) - Number(a.esEmergencia))
          .map((l) => (
            <a
              key={l.numero}
              href={`tel:${l.numero}`}
              className={`block rounded-xl border p-4 hover:bg-gray-50 ${l.esEmergencia ? "border-red-300" : "border-gray-300"}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                {/* "Llamar a" va como texto, no como aria-label: el nombre accesible debe CONTENER todo el
                    texto visible de la tarjeta (WCAG 2.5.3), y un aria-label lo reemplaza entero. */}
                <span className="font-semibold">
                  <span className="sr-only">Llamar a </span>
                  {l.nombre}
                </span>
                <span className={`font-mono text-lg font-bold ${l.esEmergencia ? (v2 ? "text-emergencia-texto" : "text-red-600") : "text-gray-700"}`}>
                  {l.numero}
                </span>
              </div>
              <span
                className={`mt-1 inline-block rounded px-1.5 py-0.5 text-xs font-bold uppercase ${l.esEmergencia ? "bg-red-100 text-red-700" : (v2 ? "bg-gray-100 text-gray-900" : "bg-gray-100 text-gray-600")}`}
              >
                {l.esEmergencia ? "Emergencia" : "Información"}
              </span>
              <p className="mt-1 text-sm text-gray-600">{l.descripcion}</p>
            </a>
          ))}
      </section>

      {/* SLOT T10.19: aquí entra la franja de /alertas. T10.15 solo reserva el sitio. */}

      {v2 && <SelectorAmenaza />}

      <h2 className="mt-10 text-xl font-bold">Qué hace cada entidad</h2>
      <div className="mt-4 space-y-4">
        {RECURSOS.map((r) => (
          <details key={r.titulo} className="rounded-lg border p-4">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{r.titulo}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
              {r.items.map((i, k) => (
                <li key={k}>{i}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>

      <h2 id={v2 ? "guia-sismo" : undefined} className="mt-10 text-xl font-bold">Guía de seguridad ante un sismo</h2>
      <p className="mt-1 text-sm text-gray-600">Qué hacer mientras llega la ayuda.</p>
      {/* El aviso va FUERA de los desplegables: se ve al llegar por el ancla, sin abrir nada. */}
      <AvisoGuiaSinFirma />
      <AvisoLineasDeColombia />
      {v2 && (
        <p className="mt-2 text-sm">
          <EnlaceConPais href="/recursos/sismo" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
            Ver el estado de la revisión de la guía de sismo y la fuente oficial
          </EnlaceConPais>
        </p>
      )}
      <div className="mt-4 space-y-4">
        {GUIA_SEGURIDAD.map((g) => (
          <details key={g.categoria} className="rounded-lg border p-4">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{g.categoria}</summary>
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
