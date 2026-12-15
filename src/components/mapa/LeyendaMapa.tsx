import { MuestraMarcador } from "./MarcadorZona";
import { NIVELES, ORDEN_NIVELES, UMBRAL_K_ANONIMATO } from "./zonas";

/** Leyenda con forma + color + texto: ningún nivel depende solo del color. */
export function LeyendaMapa() {
  return (
    <section aria-labelledby="leyenda-mapa" className="rounded-tarjeta border border-gray-200 p-4">
      <h2 id="leyenda-mapa" className="text-sm font-bold">
        Cómo leer el mapa
      </h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {ORDEN_NIVELES.map((nivel) => (
          <li key={nivel} className="flex items-start gap-3">
            <MuestraMarcador nivel={nivel} texto="n" />
            <span className="text-sm">
              <strong className="block">{NIVELES[nivel].etiqueta}</strong>
              <span className="text-gray-600">{NIVELES[nivel].regla}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-gray-600">
        El número dentro de cada marcador es el total de solicitudes activas en la zona; el tamaño crece con ese
        volumen. Solo se muestran zonas con al menos {UMBRAL_K_ANONIMATO} solicitudes, para que nadie pueda ser
        identificado. No hay datos personales.
      </p>
    </section>
  );
}
