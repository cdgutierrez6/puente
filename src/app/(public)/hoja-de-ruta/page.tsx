import type { Metadata } from "next";
import Link from "next/link";
import {
  ETIQUETA_ESTADO_ITEM,
  ORDEN_AREAS,
  TITULO_AREA,
  itemsPorArea,
  urlEvidencia,
  type EstadoItem,
} from "@/content/hoja-de-ruta";

export const metadata: Metadata = {
  title: "Hoja de ruta · Puente",
  description:
    "Qué está hecho, qué está en curso y qué todavía no existe en Puente, con el enlace a la evidencia de cada punto.",
  alternates: { canonical: "/hoja-de-ruta" },
};

/**
 * El estado no se comunica solo con color (WCAG 1.4.1): cada insignia lleva su palabra y un
 * símbolo. Ningún estado usa rojo: el rojo queda reservado a la emergencia.
 */
const CLASE_ESTADO: Record<EstadoItem, string> = {
  hecho: "border-green-800 bg-green-50 text-green-900",
  "en-curso": "border-amber-800 bg-amber-50 text-amber-950",
  "no-existe": "border-gray-700 bg-gray-100 text-gray-900",
};
const SIMBOLO_ESTADO: Record<EstadoItem, string> = { hecho: "✓", "en-curso": "◐", "no-existe": "○" };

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
          demostración con datos de ejemplo y no atiende emergencias. Ante un peligro, llama al 123.
        </p>
        <p className="text-sm text-gray-700">
          No ponemos fechas de entrega: preferimos no prometer lo que no controlamos. Los enlaces apuntan a
          la rama principal del repositorio; un archivo que aún no se haya fusionado allí puede no abrir hasta
          que se fusione.
        </p>
      </div>

      {ORDEN_AREAS.map((area) => {
        const items = itemsPorArea(area);
        if (items.length === 0) return null;
        const idTitulo = `area-${area}`;
        return (
          <section key={area} aria-labelledby={idTitulo} className="mt-10">
            <h2 id={idTitulo} className="text-2xl font-bold">
              {TITULO_AREA[area]}
            </h2>
            <ul className="mt-4 space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  id={item.id}
                  className="rounded-control border border-gray-200 bg-white p-4 shadow-elev-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{item.titulo}</h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${CLASE_ESTADO[item.estado]}`}
                    >
                      <span aria-hidden="true">{SIMBOLO_ESTADO[item.estado]}</span>
                      {ETIQUETA_ESTADO_ITEM[item.estado]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-700">{item.detalle}</p>
                  <p className="mt-2 text-sm text-gray-800">
                    <span className="font-semibold">Evidencia: </span>
                    {item.evidencia.map((e, i) => (
                      <span key={e.ruta}>
                        {i > 0 ? " · " : null}
                        <a
                          href={urlEvidencia(e.ruta)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2"
                        >
                          {e.etiqueta}
                          <span className="sr-only"> (se abre en una pestaña nueva)</span>
                        </a>
                      </span>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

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
