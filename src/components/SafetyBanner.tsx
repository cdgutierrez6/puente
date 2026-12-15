/**
 * Banda de seguridad de vida (123-first). Puente NO es una línea de emergencia; su latencia
 * no es de segundos. Se muestra en todas las superficies públicas (do-no-harm).
 *
 * El enlace es un botón-píldora de 44 px de alto: en una emergencia se pulsa con el pulgar y
 * con la mano temblando, no con la precisión de un enlace de texto.
 */
export function SafetyBanner() {
  return (
    <div
      role="region"
      aria-label="Aviso de seguridad"
      className="bg-red-700 py-2 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-sm text-white"
    >
      <p className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span>¿Hay riesgo para la vida ahora?</span>
        <a
          href="tel:123"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-bold text-red-800 hover:bg-red-50"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
          </svg>
          Llama al 123
        </a>
        <span>Puente no reemplaza a la línea de emergencias.</span>
      </p>
    </div>
  );
}
