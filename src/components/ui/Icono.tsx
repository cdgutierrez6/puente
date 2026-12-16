import { ICONOS, type NombreIcono } from "./iconos";

interface IconoProps {
  nombre: NombreIcono;
  /** Lado en px. El icono escala con el texto si se omite (1.25em). */
  tamano?: number;
  /**
   * Solo para un icono que va SOLO (sin texto al lado): se anuncia con este nombre.
   * Si hay texto al lado, no se pasa y el icono queda oculto a lectores de pantalla.
   */
  titulo?: string;
  className?: string;
}

/** Icono SVG en linea. Hereda el color (`currentColor`), asi respeta oscuro y alto contraste. */
export function Icono({ nombre, tamano, titulo, className }: IconoProps) {
  const lado = tamano ?? "1.25em";
  const accesibilidad = titulo
    ? ({ role: "img", "aria-label": titulo } as const)
    : ({ "aria-hidden": true } as const);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={lado}
      height={lado}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      className={className}
      {...accesibilidad}
    >
      {ICONOS[nombre].map((prim, i) =>
        prim.t === "path" ? (
          <path key={i} d={prim.d} />
        ) : (
          <circle key={i} cx={prim.cx} cy={prim.cy} r={prim.r} />
        ),
      )}
    </svg>
  );
}
