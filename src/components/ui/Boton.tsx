import type { ComponentProps, ReactNode } from "react";
import Link from "@/components/shell-v2/EnlaceConPais";
import { Icono } from "./Icono";
import type { NombreIcono } from "./iconos";
import { CLASE_FOCO, claseAlto, unir, type TamanoControl } from "./clases";

export type VarianteBoton = "primario" | "secundario" | "emergencia" | "fantasma";

/**
 * "emergencia" es SOLO para riesgo para la vida (SOS, 123): el rojo no se reutiliza como marca
 * (informe 10). Los tokens v2 llevan respaldo en hex para que el boton funcione tambien en v1.
 */
const CLASES_VARIANTE: Record<VarianteBoton, string> = {
  primario:
    "bg-[var(--color-accion,#0b5563)] text-[var(--color-sobre-accion,#ffffff)] hover:bg-[var(--color-accion-hover,#08404b)] border border-transparent",
  secundario:
    "bg-transparent text-[var(--color-accion,#0b5563)] border-2 border-[var(--color-accion,#0b5563)] hover:bg-black/5",
  emergencia:
    "bg-[var(--color-emergencia,#b42318)] text-white hover:bg-[var(--color-emergencia-profundo,#8f1b12)] border border-transparent",
  fantasma: "bg-transparent text-inherit border border-transparent underline underline-offset-2 hover:bg-black/5",
};

export function clasesBoton(variante: VarianteBoton, tamano: TamanoControl, anchoCompleto: boolean): string {
  return unir(
    "inline-flex items-center justify-center gap-2 rounded-[12px] px-5 text-base font-semibold",
    "cursor-pointer select-none disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:opacity-60",
    claseAlto(tamano),
    CLASES_VARIANTE[variante],
    CLASE_FOCO,
    anchoCompleto && "w-full",
  );
}

interface PropsComunes {
  variante?: VarianteBoton;
  tamano?: TamanoControl;
  anchoCompleto?: boolean;
  icono?: NombreIcono;
  children: ReactNode;
  className?: string;
}

type PropsBoton = PropsComunes &
  Omit<ComponentProps<"button">, keyof PropsComunes> & {
    href?: undefined;
    /** Mientras es true: deshabilitado y anuncia `aria-busy`, para no enviar dos veces. */
    cargando?: boolean;
  };

type PropsEnlace = PropsComunes &
  Omit<ComponentProps<"a">, keyof PropsComunes | "href"> & { href: string; cargando?: undefined };

/**
 * Boton o enlace con el mismo aspecto. Con `href` es un enlace real (un `tel:` debe ser <a>,
 * nunca un boton con JS: tiene que funcionar sin JavaScript en un telefono con mala senal).
 */
export function Boton(props: PropsBoton | PropsEnlace) {
  const { variante = "primario", tamano = "normal", anchoCompleto = false, icono, children, className } = props;
  const clase = unir(clasesBoton(variante, tamano, anchoCompleto), className);
  const contenido = (
    <>
      {icono && <Icono nombre={icono} />}
      <span>{children}</span>
    </>
  );

  if (props.href !== undefined) {
    const { href, variante: _v, tamano: _t, anchoCompleto: _a, icono: _i, children: _c, className: _cl, ...resto } = props;
    // Rutas internas por el router de Next; tel:, mailto: y externas, <a> plano.
    return href.startsWith("/") ? (
      <Link href={href} className={clase} {...resto}>
        {contenido}
      </Link>
    ) : (
      <a href={href} className={clase} {...resto}>
        {contenido}
      </a>
    );
  }

  const { cargando, variante: _v, tamano: _t, anchoCompleto: _a, icono: _i, children: _c, className: _cl, disabled, type, ...resto } = props;
  return (
    <button
      type={type ?? "button"}
      className={clase}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...resto}
    >
      {contenido}
    </button>
  );
}
