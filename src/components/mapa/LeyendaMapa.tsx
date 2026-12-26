import { MuestraGrupo, MuestraMarcador } from "./MarcadorZona";
import { contarPorNivel, NIVELES, ORDEN_NIVELES, UMBRAL_K_ANONIMATO, type ZonaMapa } from "./zonas";

/**
 * Leyenda con forma + color + texto: ningún nivel depende solo del color. Si recibe las zonas,
 * añade cuántas hay en cada nivel (es también el resumen de la situación de un vistazo).
 */
export function LeyendaMapa({ zonas }: { zonas?: readonly ZonaMapa[] }) {
  const cuentas = zonas ? contarPorNivel(zonas) : null;
  return (
    <section aria-labelledby="leyenda-mapa" className="rounded-tarjeta border border-gray-200 bg-white p-4">
      <h2 id="leyenda-mapa" className="text-sm font-bold">
        Cómo leer el mapa
      </h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {ORDEN_NIVELES.map((nivel) => (
          <li key={nivel} className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center"><MuestraMarcador nivel={nivel} texto="n" /></span>
            <span className="text-sm">
              <strong className="block">
                {NIVELES[nivel].etiqueta}
                {cuentas && (
                  <span className="font-normal text-gray-700">
                    {" · "}
                    {cuentas[nivel]} {cuentas[nivel] === 1 ? "zona" : "zonas"}
                  </span>
                )}
              </strong>
              <span className="text-gray-700">{NIVELES[nivel].regla}</span>
            </span>
          </li>
        ))}
        <li className="flex items-start gap-3 sm:col-span-3 lg:col-span-1">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center"><MuestraGrupo nivel="critico" texto="3" /></span>
          <span className="text-sm">
            <strong className="block">Zonas cercanas agrupadas</strong>
            <span className="text-gray-700">
              El número es cuántas zonas junta; la figura pequeña es la más urgente del grupo. Toca el grupo para
              acercar el mapa.
            </span>
          </span>
        </li>
      </ul>
      <p className="mt-3 text-xs text-gray-700">
        El número dentro de cada marcador es el total de solicitudes activas en la zona; el tamaño crece con ese
        volumen. Solo se muestran zonas con al menos {UMBRAL_K_ANONIMATO} solicitudes, para que sea más difícil
        identificar a alguien. No hay datos personales.
      </p>
    </section>
  );
}
