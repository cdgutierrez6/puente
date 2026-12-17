"use client";

import { useActionState, useId, useRef } from "react";
import type { ResultadoAccion } from "@/app/panel/acciones";
import { anunciar } from "./anuncios";
import { BOTON, type VarianteBoton } from "./estilos";

export interface ConfirmacionAccion {
  titulo: string;
  /** Qué va a pasar y si se puede deshacer. */
  descripcion: string;
  textoConfirmar: string;
}

interface Props {
  /** Server action que devuelve `ResultadoAccion` (las variantes `*ConResultado`). */
  accion: (formData: FormData) => Promise<ResultadoAccion>;
  /** Campos ocultos que la acción lee del FormData. */
  campos?: Record<string, string>;
  etiqueta: string;
  /** Texto que se anuncia (y lee el lector de pantalla) cuando la acción sale bien. */
  mensajeExito: string;
  variante?: VarianteBoton;
  /** Si existe, la acción pide confirmación en un <dialog> modal nativo antes de enviarse. */
  confirmar?: ConfirmacionAccion;
  className?: string;
}

/**
 * Botón de una server action con feedback accesible y confirmación opcional.
 *
 * - Sin `confirmar` es un <form action> normal: funciona incluso si el JS aún no hidrató.
 * - Con `confirmar`, el botón visible solo abre el <dialog>; el de confirmar envía ESTE formulario
 *   vía el atributo `form`. <dialog>.showModal() trae de serie el foco atrapado, Escape y fondo
 *   inerte, así que no hay trampa de foco hecha a mano que mantener.
 * - El resultado no se pinta aquí: va a la región aria-live global (ver anuncios.ts).
 */
export function FormularioAccion({
  accion,
  campos = {},
  etiqueta,
  mensajeExito,
  variante = "secundario",
  confirmar,
  className,
}: Props) {
  const idFormulario = useId();
  const idTitulo = useId();
  const idDescripcion = useId();
  const dialogo = useRef<HTMLDialogElement>(null);

  const [, enviar, pendiente] = useActionState<null, FormData>(async (_previo, formData) => {
    try {
      const resultado = await accion(formData);
      anunciar(resultado.ok ? { tipo: "ok", texto: mensajeExito } : { tipo: "error", texto: resultado.error });
    } catch {
      // Un fallo de red o un error no controlado llega aquí; el detalle nunca va al navegador.
      anunciar({ tipo: "error", texto: "No se pudo completar la acción. Revisa tu conexión e inténtalo de nuevo." });
    }
    return null;
  }, null);

  const clase = className ?? BOTON[variante];

  return (
    <>
      <form id={idFormulario} action={enviar} className="contents">
        {Object.entries(campos).map(([nombre, valor]) => (
          <input key={nombre} type="hidden" name={nombre} value={valor} />
        ))}
        {confirmar ? (
          <button type="button" className={clase} disabled={pendiente} onClick={() => dialogo.current?.showModal()}>
            {pendiente ? "Enviando…" : etiqueta}
          </button>
        ) : (
          <button type="submit" className={clase} disabled={pendiente}>
            {pendiente ? "Enviando…" : etiqueta}
          </button>
        )}
      </form>

      {confirmar && (
        <dialog
          ref={dialogo}
          aria-labelledby={idTitulo}
          aria-describedby={idDescripcion}
          className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl p-0 shadow-elev-3 backdrop:bg-black/60"
        >
          <div className="p-5">
            <h2 id={idTitulo} className="text-lg font-bold text-gray-900">
              {confirmar.titulo}
            </h2>
            <p id={idDescripcion} className="mt-2 text-sm text-gray-700">
              {confirmar.descripcion}
            </p>
            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              {/* autoFocus en Cancelar: el foco inicial cae en la opción segura, no en la destructiva. */}
              <button type="button" autoFocus className={BOTON.secundario} onClick={() => dialogo.current?.close()}>
                Cancelar
              </button>
              <button
                type="submit"
                form={idFormulario}
                className={variante === "peligro" ? BOTON.peligro : BOTON.primario}
                onClick={() => dialogo.current?.close()}
              >
                {confirmar.textoConfirmar}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
