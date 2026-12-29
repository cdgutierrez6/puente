import { esModoDemo } from "@/lib/modo";
import { reiniciarDemoAccion } from "./acciones-demo";
import { FormularioAccion } from "./FormularioAccion";

/**
 * Banda del panel en la versión de demostración: recuerda que los casos son ficticios y ofrece
 * "Reiniciar demo". Complementa al DemoBanner global (que va arriba de TODO el sitio): esta es la
 * que acompaña la tarea del coordinador. En piloto/producción no renderiza nada.
 */
export function BandaDemoPanel({ puedeReiniciar }: { puedeReiniciar: boolean }) {
  if (!esModoDemo()) return null;

  return (
    <section
      aria-label="Datos de ejemplo"
      className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-500 bg-amber-50 p-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-amber-950">
        <strong>Estás viendo datos de ejemplo.</strong> Los casos y las personas son ficticios; lo que hagas aquí no llega a ningún equipo de ayuda.
      </p>
      {puedeReiniciar && (
        <FormularioAccion
          accion={reiniciarDemoAccion}
          etiqueta="Reiniciar datos ficticios"
          mensajeExito="Listo: volvieron los casos de ejemplo."
          variante="secundario"
          confirmar={{
            titulo: "¿Reiniciar los datos ficticios?",
            descripcion:
              "Se borran todos los casos ficticios actuales (también los que otras personas hayan creado) y se vuelven a cargar los de ejemplo. No afecta a datos reales.",
            textoConfirmar: "Sí, reiniciar",
          }}
        />
      )}
    </section>
  );
}
