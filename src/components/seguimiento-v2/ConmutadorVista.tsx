import type { VistaMapa } from "./conexion";

const OPCIONES: readonly { valor: VistaMapa; etiqueta: string }[] = [
  { valor: "mapa", etiqueta: "Mapa" },
  { valor: "lista", etiqueta: "Lista" },
];

/**
 * Conmutador Mapa | Lista. Son botones con `aria-pressed` (no pestañas ni radios): cambia lo que
 * se muestra en la misma página y cada uno anuncia si está activo. El estado activo se distingue
 * también por el relleno y la marca ✓, no solo por el color.
 */
export function ConmutadorVista({ vista, onCambiar }: { vista: VistaMapa; onCambiar: (v: VistaMapa) => void }) {
  return (
    <div role="group" aria-label="Cómo ver las zonas" className="inline-flex overflow-hidden rounded-[12px] border-2 border-[var(--color-accion,#0b5563)]">
      {OPCIONES.map((o) => {
        const activa = o.valor === vista;
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={activa}
            onClick={() => onCambiar(o.valor)}
            className={`min-h-12 min-w-24 px-5 text-base font-semibold ${
              activa
                ? "bg-[var(--color-accion,#0b5563)] text-[var(--color-sobre-accion,#ffffff)]"
                : "bg-transparent text-[var(--color-accion,#0b5563)] hover:bg-black/5"
            }`}
          >
            {activa && <span aria-hidden="true">✓ </span>}
            {o.etiqueta}
          </button>
        );
      })}
    </div>
  );
}
