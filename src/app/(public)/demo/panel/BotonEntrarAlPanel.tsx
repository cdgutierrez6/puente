"use client";

import { useActionState } from "react";
import { entrarComoDemo } from "@/app/(auth)/ingresar/demo-acciones";
import type { ResultadoAccion } from "@/app/panel/acciones";

/**
 * "Entrar al panel de ejemplo". No recibe ni muestra credenciales: la server action
 * `entrarComoDemo` las resuelve en el servidor y, en éxito, redirige a /panel (no vuelve aquí).
 * Solo el error regresa y se lee en voz alta con `role="alert"`.
 */
export function BotonEntrarAlPanel() {
  const [resultado, accion, pendiente] = useActionState<ResultadoAccion | null>(() => entrarComoDemo(), null);
  return (
    <form action={accion} className="flex flex-col gap-2">
      <button
        type="submit"
        disabled={pendiente}
        className="inline-flex min-h-12 items-center justify-center rounded-control bg-marca px-6 text-base font-semibold text-white shadow-elev-1 hover:bg-marca-oscuro disabled:cursor-wait disabled:opacity-70"
      >
        {pendiente ? "Entrando…" : "Entrar al panel de ejemplo"}
      </button>
      {resultado && !resultado.ok && (
        <p role="alert" className="text-sm font-medium text-red-800">
          {resultado.error}
        </p>
      )}
    </form>
  );
}
