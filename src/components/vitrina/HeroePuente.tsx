import "./vitrina.css";

/** Cantidad de tablones del tablero. Fija: el SVG es decorativo y su forma no depende de datos. */
const TABLONES = 9;
const ANCHO = 360;
const ALTO = 150;
const Y_TABLERO = 104;

/**
 * Héroe: un puente que une dos orillas ("conecta a quien necesita ayuda con quien puede darla").
 * SVG en línea, sin imágenes ni JS propio: no pesa en la ruta crítica y funciona con mala señal.
 * Es decorativo (`aria-hidden`): no dice nada que el texto de al lado no diga, y no promete nada.
 * Los colores salen de los tokens v2; el rojo NO aparece (es solo de emergencia).
 */
export function HeroePuente({ className }: { className?: string }) {
  const separacion = (ANCHO - 120) / (TABLONES - 1);
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      width={ANCHO}
      height={ALTO}
      className={className}
      fill="none"
    >
      {/* Orillas */}
      <path d={`M0 ${Y_TABLERO}h56v46H0z`} fill="var(--color-hueso)" stroke="var(--color-linea-suave)" strokeWidth="2" />
      <path d={`M${ANCHO - 56} ${Y_TABLERO}h56v46h-56z`} fill="var(--color-hueso)" stroke="var(--color-linea-suave)" strokeWidth="2" />
      {/* Arco: se traza una vez, al entrar en pantalla (PuenteAlEntrar) */}
      <path
        className="vit-arco"
        pathLength={1}
        d={`M56 ${Y_TABLERO}C110 20 250 20 ${ANCHO - 56} ${Y_TABLERO}`}
        stroke="var(--color-accion)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Tablones: aparecen de una orilla a la otra */}
      {Array.from({ length: TABLONES }, (_, i) => (
        <rect
          key={i}
          className="vit-tablon"
          style={{ ["--i" as string]: i }}
          x={60 + i * separacion - 10}
          y={Y_TABLERO - 6}
          width="20"
          height="8"
          rx="2"
          fill="var(--color-calido)"
        />
      ))}
      <path d={`M56 ${Y_TABLERO + 3}H${ANCHO - 56}`} stroke="var(--color-tinta-2)" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}
