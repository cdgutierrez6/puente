/**
 * Indicador de "esto se abre". No va en el set de `Icono` (cerrado a los 24 del informe 10): es parte
 * del control, no un icono de contenido. Quien lo usa decide cómo gira según el estado de su `<details>`.
 */
export function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 transition-transform motion-reduce:transition-none ${className}`}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
