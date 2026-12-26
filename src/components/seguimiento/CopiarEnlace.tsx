"use client";

import { useState } from "react";

export const TEXTO_COPIAR = {
  boton: "Copiar el enlace de mi caso",
  copiado: "Enlace copiado. Pégalo en un lugar seguro.",
  fallo: "No se pudo copiar solo. Mantén presionado el enlace de abajo para copiarlo.",
} as const;

type Estado = { tipo: "inicial" } | { tipo: "copiado" } | { tipo: "fallo"; enlace: string };

/**
 * Copia la dirección de esta página, que es la única llave del caso. El enlace no sale del
 * dispositivo: no se envía a ningún servidor. Si el navegador no deja copiar (permiso, contexto no
 * seguro), se muestra para copiarlo a mano: la persona no puede quedarse sin su enlace.
 */
export function CopiarEnlace() {
  const [estado, setEstado] = useState<Estado>({ tipo: "inicial" });

  async function copiar() {
    const enlace = window.location.href;
    try {
      await navigator.clipboard.writeText(enlace);
      setEstado({ tipo: "copiado" });
    } catch {
      setEstado({ tipo: "fallo", enlace });
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => void copiar()}
        className="inline-flex min-h-12 items-center rounded-lg border-2 border-gray-900 bg-white px-4 text-base font-semibold text-gray-900"
      >
        {TEXTO_COPIAR.boton}
      </button>
      <p role="status" className="mt-1 text-sm font-semibold">
        {estado.tipo === "copiado" ? TEXTO_COPIAR.copiado : estado.tipo === "fallo" ? TEXTO_COPIAR.fallo : ""}
      </p>
      {estado.tipo === "fallo" && <p className="select-all break-all text-sm">{estado.enlace}</p>}
    </div>
  );
}
