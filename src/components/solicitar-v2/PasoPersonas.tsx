"use client";

import { Boton, Ficha, Paso } from "../ui";
import { AvisoPeligro } from "./AvisoPeligro";
import { FICHA_VULNERABILIDAD, acotarPersonas, haySenalDePeligro, type Respuestas } from "./respuestas";
import { TEXTO_PERSONAS as T, TITULOS_PASO } from "./textos";

interface Props {
  r: Respuestas;
  cambiar: (parcial: Partial<Respuestas>) => void;
  enfocar: boolean;
}

/** Paso 3: contador de personas y casillas de vulnerabilidad. Todo opcional: avanzar sin tocar nada es válido. */
export function PasoPersonas({ r, cambiar, enfocar }: Props) {
  return (
    <Paso titulo={TITULOS_PASO[2]} enfocar={enfocar}>
      <div role="group" aria-labelledby="etiqueta-personas" className="flex flex-col gap-2">
        <p id="etiqueta-personas" className="text-base font-semibold">
          {T.etiqueta}
        </p>
        <p className="text-sm">{T.ayudaContador}</p>
        <div className="flex items-center gap-4">
          <Boton
            variante="secundario"
            tamano="grande"
            aria-label={T.menos}
            disabled={r.personas <= 1}
            onClick={() => cambiar({ personas: acotarPersonas(r.personas - 1) })}
          >
            −
          </Boton>
          <output aria-live="polite" className="min-w-12 text-center text-3xl font-bold">
            {r.personas}
          </output>
          <Boton
            variante="secundario"
            tamano="grande"
            aria-label={T.mas}
            onClick={() => cambiar({ personas: acotarPersonas(r.personas + 1) })}
          >
            +
          </Boton>
        </div>
      </div>

      <div role="group" aria-labelledby="ayuda-grupos" className="flex flex-col gap-2">
        <p id="ayuda-grupos" className="text-base">
          {T.hayAlguien}
        </p>
        <div className="grid grid-cols-2 gap-3 min-[560px]:grid-cols-3">
          {FICHA_VULNERABILIDAD.map(({ clave, etiqueta, icono }) => (
            <Ficha
              key={clave}
              icono={icono}
              etiqueta={etiqueta}
              marcada={r.vulnerabilidad[clave]}
              onClick={() => cambiar({ vulnerabilidad: { ...r.vulnerabilidad, [clave]: !r.vulnerabilidad[clave] } })}
            />
          ))}
        </div>
      </div>
      {haySenalDePeligro(r) && <AvisoPeligro />}
    </Paso>
  );
}
