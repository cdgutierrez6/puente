/** Mensaje de error de UN campo. El `id` es el que el control referencia en aria-describedby. */
export function MensajeCampo({ id, mensaje }: { id: string; mensaje?: string }) {
  if (!mensaje) return null;
  return (
    <p id={id} className="mt-1 flex items-start gap-1.5 text-sm font-medium text-red-800">
      <span aria-hidden="true">⚠</span>
      <span>{mensaje}</span>
    </p>
  );
}
