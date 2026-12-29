"use client";

import { useState, useTransition } from "react";
import { entrarComoDemo } from "@/app/(auth)/ingresar/demo-acciones";
import { BOTON } from "./estilos";

/**
 * "Entrar como coordinador de ejemplo". No recibe ni muestra credenciales: la server action las
 * resuelve en el servidor. En éxito la acción redirige a /panel (no vuelve aquí); solo el error
 * regresa y se muestra en línea, con `role="alert"` para que se lea al aparecer.
 */
export function EntrarComoDemo() {
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();

  return (
    <div className="mt-4">
      <button
        type="button"
        disabled={pendiente}
        className={`${BOTON.secundario} w-full`}
        onClick={() =>
          iniciar(async () => {
            setError("");
            try {
              const r = await entrarComoDemo();
              if (!r.ok) setError(r.error);
            } catch {
              setError("No se pudo entrar como coordinador de ejemplo. Revisa tu conexión e inténtalo de nuevo.");
            }
          })
        }
      >
        {pendiente ? "Entrando…" : "Entrar como coordinador de ejemplo"}
      </button>
      <p className="mt-2 text-xs text-gray-600">Proyecto completo, sin datos reales: entras con una cuenta ficticia y casos de ejemplo.</p>
      <div role="alert">{error && <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}</div>
    </div>
  );
}
