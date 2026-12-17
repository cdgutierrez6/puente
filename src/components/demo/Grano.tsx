/**
 * Capa de textura (grano) para dar profundidad a un fondo liso. Decorativa: no recibe foco ni la
 * lee un lector de pantalla, y el patrón es un SVG en línea (sin petición de red). Va en un
 * contenedor `relative`; `pointer-events-none` evita que tape clics.
 */
const SVG_GRANO =
  "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>";

export function Grano() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-multiply"
      style={{ backgroundImage: `url("data:image/svg+xml;utf8,${SVG_GRANO}")` }}
    />
  );
}
