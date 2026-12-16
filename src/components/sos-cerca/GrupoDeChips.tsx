"use client";

import { Boton } from "@/components/ui";
import type { Chip } from "@/content/atrapado/chips";

interface Props {
  leyenda: string;
  opciones: readonly Chip[];
  /** Ids elegidos. Un grupo de una sola opción pasa un arreglo de 0 o 1 elemento. */
  elegidos: readonly string[];
  alCambiar: (ids: string[]) => void;
  multiple?: boolean;
}

/**
 * Botones de un toque (chips). Cada uno anuncia `aria-pressed`: el estado no depende del color.
 * Tocar el elegido otra vez lo quita, porque "no sé" también es una respuesta válida y no
 * contestar no debe bloquear nada.
 */
export function GrupoDeChips({ leyenda, opciones, elegidos, alCambiar, multiple = false }: Props) {
  function alternar(id: string) {
    const ya = elegidos.includes(id);
    if (multiple) alCambiar(ya ? elegidos.filter((x) => x !== id) : [...elegidos, id]);
    else alCambiar(ya ? [] : [id]);
  }
  return (
    <fieldset className="space-y-2">
      <legend className="text-base font-semibold">{leyenda}</legend>
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => (
          <Boton
            key={o.id}
            type="button"
            variante={elegidos.includes(o.id) ? "primario" : "secundario"}
            aria-pressed={elegidos.includes(o.id)}
            onClick={() => alternar(o.id)}
          >
            {o.etiqueta}
          </Boton>
        ))}
      </div>
    </fieldset>
  );
}
