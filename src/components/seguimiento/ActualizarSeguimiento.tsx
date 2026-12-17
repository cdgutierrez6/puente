"use client";

import { useCallback, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { iniciarPolling } from "./polling";

/**
 * Botón "Actualizar" + polling suave de la vista de seguimiento. `router.refresh()` vuelve a
 * ejecutar el server component conservando el estado del cliente (lo que la persona está
 * escribiendo en el composer no se pierde). `pendiente` deshabilita el botón mientras dura el refresco.
 */
export function ActualizarSeguimiento() {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const marcar = useRef<() => void>(() => {});

  const refrescar = useCallback(() => {
    iniciar(() => {
      router.refresh();
    });
  }, [router]);

  useEffect(() => {
    const p = iniciarPolling({ documento: document, refrescar });
    marcar.current = p.marcarRefresco;
    return p.detener;
  }, [refrescar]);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => {
          marcar.current();
          refrescar();
        }}
        disabled={pendiente}
        className="min-h-11 rounded-lg border border-gray-400 bg-white px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-60"
      >
        {pendiente ? "Actualizando…" : "Actualizar"}
      </button>
      <p role="status" className="text-xs text-gray-600">
        Se actualiza solo cada 30 segundos.
      </p>
    </div>
  );
}
