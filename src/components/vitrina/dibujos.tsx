/**
 * Dibujos simbólicos de la portada: SVG en línea, decorativos (`aria-hidden`), sin JavaScript.
 * No representan hechos ni personas; los colores salen de los tokens v2 (sin rojo).
 */
const TRAZO = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Icono({ children }: { children: React.ReactNode }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" width="48" height="48" className="shrink-0 text-accion" {...TRAZO}>
      {children}
    </svg>
  );
}

/** En el orden de `COMO_FUNCIONA`: contar, revisar, seguir. */
export const ICONOS_DE_PASO = [
  <Icono key="contar">
    <path d="M6 10h36v24H20l-9 8v-8H6z" />
    <path d="M24 29s-6-5.5-6-9.5a6 6 0 0 1 12 0c0 4-6 9.5-6 9.5z" />
  </Icono>,
  <Icono key="revisar">
    <path d="M9 7h22v34H9z" />
    <path d="M15 16h10M15 24h10M15 32l3 3 6-6" />
    <circle cx="38" cy="22" r="5" />
    <path d="M31 40a7 7 0 0 1 14 0" />
  </Icono>,
  <Icono key="seguir">
    <path d="M6 14h4M14 14h2" />
    <circle cx="8" cy="14" r="3" />
    <circle cx="22" cy="14" r="3" />
    <circle cx="36" cy="14" r="3" />
    <path d="M11 14h8M25 14h8" />
    <path d="M14 29h20v13H14zM18 29v-3a6 6 0 0 1 12 0v3" />
  </Icono>,
];

/** Zonas agrupadas en hexágonos, sin casas: el mapa que describe «El mapa no te señala». Ficticio. */
export function MapaDeZonas({ className }: { className?: string }) {
  const hex = (x: number, y: number) => `M${x} ${y}l20-12 20 12v24l-20 12-20-12z`;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 190 110" width="190" height="110" className={className}>
      {[
        [10, 16, 0.12],
        [52, 16, 0.3],
        [94, 16, 0.12],
        [31, 52, 0.12],
        [73, 52, 0.5],
        [115, 52, 0.22],
      ].map(([x, y, opacidad]) => (
        <path key={`${x}-${y}`} d={hex(x, y)} fill="var(--color-accion)" fillOpacity={opacidad} stroke="var(--color-accion)" strokeWidth="2" />
      ))}
    </svg>
  );
}
