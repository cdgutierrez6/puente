import type { ComponentProps } from "react";
import { Icono } from "./Icono";
import type { NombreIcono } from "./iconos";
import { CLASE_FOCO, unir } from "./clases";

interface FichaProps extends Omit<ComponentProps<"button">, "children" | "aria-pressed"> {
  icono: NombreIcono;
  etiqueta: string;
  marcada: boolean;
}

/** Medidas minimas de la ficha (informe 10, 6.7): 96x88 px, mayor que el piso tactil de 44. */
export const FICHA_MIN_ANCHO_PX = 96;
export const FICHA_MIN_ALTO_PX = 88;

/**
 * Boton-conmutador (icono + etiqueta) para elegir sin escribir. El estado marcado se ve por
 * borde grueso + un check + `aria-pressed`: nunca depende solo del color (WCAG 1.4.1).
 */
export function Ficha({ icono, etiqueta, marcada, className, type, ...resto }: FichaProps) {
  return (
    <button
      type={type ?? "button"}
      aria-pressed={marcada}
      className={unir(
        "relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[20px] px-3 py-2 text-center text-base font-semibold",
        `min-h-[${FICHA_MIN_ALTO_PX}px] min-w-[${FICHA_MIN_ANCHO_PX}px]`,
        marcada
          ? "border-4 border-[var(--color-accion,#0b5563)] bg-[var(--color-hueso,#f1ece3)]"
          : "border-2 border-[var(--color-linea,#6b665c)] bg-transparent",
        CLASE_FOCO,
        className,
      )}
      {...resto}
    >
      <Icono nombre={icono} tamano={28} />
      <span>{etiqueta}</span>
      {marcada && <Icono nombre="check" tamano={18} className="absolute right-2 top-2" />}
    </button>
  );
}
