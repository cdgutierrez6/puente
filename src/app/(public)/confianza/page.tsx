import { AvisoLineasDeColombia } from "@/components/AvisoLineasDeColombia";
import type { Metadata } from "next";
import { TRANSPARENCIA } from "@/content/informacion";
import { ETIQUETA_ESTADO, PUNTOS_PILOTO, type EstadoPunto } from "@/content/estado-piloto";

export const metadata: Metadata = {
  title: "Privacidad y confianza · Puente",
  description: "Cómo Puente protege los datos de las víctimas (Ley 1581 de 2012) y qué falta antes de recibir casos reales.",
};

/**
 * El estado no se comunica solo con color (WCAG 1.4.1): cada insignia lleva su palabra y un
 * símbolo, y los tonos son los de mayor contraste disponibles sobre blanco.
 */
const CLASE_ESTADO: Record<EstadoPunto, string> = {
  listo: "border-green-800 bg-green-50 text-green-900",
  parcial: "border-amber-800 bg-amber-50 text-amber-950",
  pendiente: "border-gray-700 bg-gray-100 text-gray-900",
};
const SIMBOLO_ESTADO: Record<EstadoPunto, string> = { listo: "✓", parcial: "◐", pendiente: "○" };

export default function ConfianzaPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Privacidad y confianza</h1>
      <AvisoLineasDeColombia />
      <div className="mt-6 space-y-4 text-gray-800">
        {TRANSPARENCIA.split("\n\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {[
          ["🔒 Contacto privado", "Tu teléfono y dirección solo los ve un coordinador verificado que toma tu caso — y cada acceso queda auditado."],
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

      <section aria-labelledby="titulo-en-tu-telefono" className="mt-8 space-y-2">
        <h2 id="titulo-en-tu-telefono" className="text-2xl font-bold">
          Lo que queda en tu teléfono
        </h2>
        <p className="text-gray-800">
          Si eliges un país o activas el modo voz, esas dos preferencias se guardan solo en tu teléfono. El modo voz
          viene apagado; si lo activas usa el micrófono, y lo que digas puede enviarse al proveedor del teléfono o del
          navegador.
        </p>
      </section>

      <section id="estado-del-piloto" aria-labelledby="titulo-estado-piloto" className="mt-12">
        <h2 id="titulo-estado-piloto" className="text-2xl font-bold">
          Estado del piloto
        </h2>
        <p className="mt-2 text-gray-800">
          Proyecto completo, sin datos reales: todavía no atiende emergencias. Antes de recibir casos de
          personas reales falta lo que ves abajo; lo publicamos tal como está, sin adornos. Todavía no hay cifras
          de impacto ni testimonios, porque no existen.
        </p>
        <ul className="mt-6 space-y-3">
          {PUNTOS_PILOTO.map((p) => (
            <li key={p.id} className="rounded-control border border-gray-200 bg-white p-4 shadow-elev-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{p.titulo}</h3>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${CLASE_ESTADO[p.estado]}`}>
                  <span aria-hidden="true">{SIMBOLO_ESTADO[p.estado]}</span>
                  {ETIQUETA_ESTADO[p.estado]}
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-700">{p.detalle}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
