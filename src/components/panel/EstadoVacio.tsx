import type { ReactNode } from "react";

/** Estado vacío / de error de una lista. `alerta` lo anuncia de inmediato (fallos de carga). */
export function EstadoVacio({ titulo, children, alerta = false }: { titulo: string; children?: ReactNode; alerta?: boolean }) {
  return (
    <div
      role={alerta ? "alert" : "status"}
      className={`mt-6 rounded-2xl border-2 border-dashed p-6 text-center ${alerta ? "border-red-400 bg-red-50" : "border-gray-300"}`}
    >
      <p className="text-base font-semibold text-gray-900">{titulo}</p>
      {children && <div className="mt-2 text-sm text-gray-700">{children}</div>}
    </div>
  );
}
