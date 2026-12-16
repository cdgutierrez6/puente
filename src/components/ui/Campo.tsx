import type { ComponentProps } from "react";
import { Icono } from "./Icono";
import { CLASE_FOCO, claseAlto, unir } from "./clases";

interface CampoProps extends Omit<ComponentProps<"input">, "id" | "name"> {
  /** Sirve de `name` y de base para los ids de etiqueta, ayuda y error: debe ser unico en la pagina. */
  nombre: string;
  etiqueta: string;
  ayuda?: string;
  /** Mensaje de error ya redactado en palabras (que paso y que hacer). */
  error?: string;
}

export const idAyuda = (nombre: string) => `${nombre}-ayuda`;
export const idError = (nombre: string) => `${nombre}-error`;

/**
 * Campo de texto con etiqueta visible, ayuda y error. El error lleva icono + texto (no solo
 * rojo) y `role="alert"`. Tamano de letra 16 px o mas: evita el zoom automatico de iOS.
 */
export function Campo({ nombre, etiqueta, ayuda, error, required, className, ...resto }: CampoProps) {
  const descritoPor = [ayuda && idAyuda(nombre), error && idError(nombre)].filter(Boolean).join(" ");
  return (
    <div className={unir("flex flex-col gap-1", className)}>
      <label htmlFor={nombre} className="text-base font-semibold">
        {etiqueta}
        {required && <span className="font-normal"> (obligatorio)</span>}
      </label>
      {ayuda && (
        <p id={idAyuda(nombre)} className="text-sm text-[var(--color-tinta-suave-2,#4a4740)]">
          {ayuda}
        </p>
      )}
      <input
        id={nombre}
        name={nombre}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={descritoPor || undefined}
        className={unir(
          "w-full rounded-[12px] bg-transparent px-3 text-base",
          claseAlto("normal"),
          error ? "border-2 border-[var(--color-emergencia,#b42318)]" : "border-2 border-[var(--color-linea,#6b665c)]",
          CLASE_FOCO,
        )}
        {...resto}
      />
      {error && (
        <p id={idError(nombre)} role="alert" className="flex items-start gap-1 text-sm font-semibold">
          <Icono nombre="advertencia" tamano={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
