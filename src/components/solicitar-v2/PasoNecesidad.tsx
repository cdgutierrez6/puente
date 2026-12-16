"use client";

import { Ficha, Paso } from "../ui";
import { AvisoPeligro } from "./AvisoPeligro";
import {
  FICHA_POR_CATEGORIA,
  ORDEN_FICHAS,
  alternarCategoria,
  haySenalDePeligro,
  type Respuestas,
} from "./respuestas";
import { TEXTO_NECESIDAD as T, TITULOS_PASO } from "./textos";

interface Props {
  r: Respuestas;
  cambiar: (parcial: Partial<Respuestas>) => void;
  error: string | null;
  enfocar: boolean;
}

/** Paso 2: fichas con icono, una por categoría del contrato. Se pueden marcar varias. */
export function PasoNecesidad({ r, cambiar, error, enfocar }: Props) {
  return (
    <Paso titulo={TITULOS_PASO[1]} enfocar={enfocar}>
      <p id="ayuda-necesidad" className="text-base">
        {T.ayuda}
      </p>
      <div
        role="group"
        aria-labelledby="ayuda-necesidad"
        className="grid grid-cols-2 gap-3 min-[560px]:grid-cols-3"
      >
        {ORDEN_FICHAS.map((categoria) => (
          <Ficha
            key={categoria}
            icono={FICHA_POR_CATEGORIA[categoria].icono}
            etiqueta={FICHA_POR_CATEGORIA[categoria].etiqueta}
            marcada={r.categorias.includes(categoria)}
            onClick={() => cambiar({ categorias: alternarCategoria(r.categorias, categoria) })}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-base font-semibold">
          {error}
        </p>
      )}
      {haySenalDePeligro(r) && <AvisoPeligro />}
    </Paso>
  );
}
