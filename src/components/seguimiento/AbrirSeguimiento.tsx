"use client";

import { useRef, useState } from "react";
import { useHrefConPais } from "../shell-v2/useNumeroDelShell";
import { Boton } from "../ui";
import { rutaDesdeEntrada } from "./ruta-desde-entrada";

const ERROR_FORMA = "No reconocemos ese código. Copia el enlace completo que guardaste y pégalo aquí.";

/**
 * Campo para volver al caso. El código es la credencial de la persona, así que NO sale de aquí más
 * que como ruta de su propio seguimiento: no se guarda, no se registra y no viaja a ninguna API.
 * El <input> no tiene `name` a propósito: si se envía antes de que cargue JavaScript, el navegador
 * no lo pone en la URL (`?codigo=…` quedaría en el historial y en los registros del servidor).
 */
export function AbrirSeguimiento() {
  const campo = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(false);
  const conPais = useHrefConPais();

  function abrir(e: React.FormEvent) {
    e.preventDefault();
    const ruta = rutaDesdeEntrada(campo.current?.value ?? "");
    if (!ruta) {
      setError(true);
      campo.current?.focus();
      return;
    }
    // No es un enlace que `ConservarPais` pueda ver: el país elegido se añade aquí.
    window.location.assign(conPais(ruta));
  }

  return (
    <form onSubmit={abrir} noValidate className="mt-5 flex flex-col gap-2">
      <label htmlFor="codigo-seguimiento" className="text-base font-semibold">
        Pega tu enlace o código de seguimiento
      </label>
      <input
        ref={campo}
        id="codigo-seguimiento"
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        onChange={() => setError(false)}
        aria-invalid={error || undefined}
        aria-describedby={error ? "codigo-seguimiento-error" : undefined}
        className="min-h-12 w-full rounded-lg border-2 border-gray-500 bg-white px-3 text-base text-gray-900"
      />
      {error && (
        <p id="codigo-seguimiento-error" role="alert" className="text-sm font-semibold">
          {ERROR_FORMA}
        </p>
      )}
      <Boton type="submit" tamano="grande" anchoCompleto>
        Abrir mi seguimiento
      </Boton>
      <noscript>
        <p className="text-sm font-semibold">
          Este botón necesita JavaScript. Abre tu enlace completo escribiéndolo en la barra de direcciones del navegador.
        </p>
      </noscript>
    </form>
  );
}
