import type { ReactNode } from "react";

/** Id estable de un campo del registro: el wizard lo usa para enfocar el primer campo inválido. */
export const idCampo = (nombre: string) => `registro-${nombre}`;

interface Props {
  nombre: string;
  etiqueta: string;
  valor: string;
  alCambiar: (v: string) => void;
  error?: string;
  ayuda?: string;
  type?: "text" | "email";
  autoComplete?: string;
  multilinea?: boolean;
  filas?: number;
  /** Controles a la derecha del input (p. ej. el botón mostrar/ocultar). */
  extra?: ReactNode;
  maxLength?: number;
}

/**
 * Campo de formulario accesible: etiqueta visible, ayuda y error enlazados con aria-describedby,
 * aria-invalid, y texto de 16 px (por debajo, iOS hace zoom al enfocar). Solo presentación.
 */
export function CampoTexto({
  nombre,
  etiqueta,
  valor,
  alCambiar,
  error,
  ayuda,
  type = "text",
  autoComplete,
  multilinea,
  filas = 3,
  maxLength,
}: Props) {
  const id = idCampo(nombre);
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  const describedBy = [ayuda ? idAyuda : null, error ? idError : null].filter(Boolean).join(" ") || undefined;
  const clases = `mt-1 block w-full rounded-control border p-3 text-base ${
    error ? "border-red-700 bg-red-50" : "border-gray-400 bg-white"
  }`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {etiqueta}
      </label>
      {ayuda && (
        <p id={idAyuda} className="mt-0.5 text-xs text-gray-500">
          {ayuda}
        </p>
      )}
      {multilinea ? (
        <textarea
          id={id}
          rows={filas}
          value={valor}
          maxLength={maxLength}
          onChange={(e) => alCambiar(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={clases}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={valor}
          maxLength={maxLength}
          autoComplete={autoComplete}
          onChange={(e) => alCambiar(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={clases}
        />
      )}
      {error && (
        <p id={idError} className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
