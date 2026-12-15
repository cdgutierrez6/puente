"use client";

import { useState } from "react";
import { idCampo } from "./CampoTexto";

interface Props {
  valor: string;
  alCambiar: (v: string) => void;
  error?: string;
  minimo: number;
}

/**
 * Contraseña con mostrar/ocultar. Pegar está PERMITIDO a propósito: bloquearlo empuja a usar
 * contraseñas cortas y tecleables, y rompe a los gestores de contraseñas (guía NIST SP 800-63B).
 * `autoComplete="new-password"` deja que el gestor proponga una fuerte.
 */
export function CampoContrasena({ valor, alCambiar, error, minimo }: Props) {
  const [visible, setVisible] = useState(false);
  const id = idCampo("password");
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        Contraseña
      </label>
      <p id={idAyuda} className="mt-0.5 text-xs text-gray-500">
        Mínimo {minimo} caracteres. Puedes pegarla desde tu gestor de contraseñas.
      </p>
      <div className="mt-1 flex gap-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={valor}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => alCambiar(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${idAyuda} ${idError}` : idAyuda}
          className={`block w-full min-w-0 rounded-control border p-3 text-base ${
            error ? "border-red-700 bg-red-50" : "border-gray-400 bg-white"
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          className="min-h-12 shrink-0 rounded-control border border-gray-400 px-3 text-sm font-medium"
        >
          {visible ? "Ocultar" : "Mostrar"}
          <span className="sr-only"> contraseña</span>
        </button>
      </div>
      {error && (
        <p id={idError} className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
