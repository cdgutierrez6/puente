import type { FuenteOficial } from "@/content/amenazas";

/** Enlace a la autoridad oficial. Dice si la página fue abierta por una persona de Puente o no. */
export function EnlaceAutoridad({ fuente }: { fuente: FuenteOficial | null }) {
  if (fuente === null) {
    return <p className="text-sm text-gray-700">No tenemos una página oficial confirmada para esta amenaza. Pregunta a la alcaldía o a la gestión del riesgo de tu municipio.</p>;
  }
  return (
    <p className="text-sm">
      Consulta a la autoridad:{" "}
      <a
        href={fuente.url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold underline underline-offset-2"
      >
        {fuente.nombre}
        <span className="sr-only"> (se abre en otra pestaña y sale de Puente)</span>
      </a>
      {fuente.tipoAcceso === "pagina_abierta" ? null : (
        <span className="block text-gray-600">Aún no hemos confirmado que este enlace funcione.</span>
      )}
    </p>
  );
}
