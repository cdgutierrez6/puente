/**
 * Banda de seguridad de vida (123-first). Puente NO es una línea de emergencia; su latencia
 * no es de segundos. Se muestra en todas las superficies públicas (do-no-harm).
 */
export function SafetyBanner() {
  return (
    <div className="bg-red-700 px-4 py-2 text-center text-sm text-white">
      🚨 ¿Hay riesgo para la vida ahora?{" "}
      <a href="tel:123" className="font-bold underline">
        Llama al 123
      </a>{" "}
      — Puente no reemplaza a la línea de emergencias.
    </div>
  );
}
