import type { ReactNode } from "react";
import { Icono } from "./Icono";
import type { NombreIcono } from "./iconos";
import { unir } from "./clases";

export type VarianteAviso = "info" | "ok" | "aviso" | "error" | "emergencia";

/** Cada variante: icono + palabra + borde. El color sola nunca distingue el estado (WCAG 1.4.1). */
export const DATOS_AVISO: Record<VarianteAviso, { icono: NombreIcono; palabra: string; clase: string; alerta: boolean }> = {
  info: { icono: "mensaje", palabra: "Información", clase: "border-[var(--color-info,#1d4f91)] bg-[var(--color-hueso,#f1ece3)]", alerta: false },
  ok: { icono: "check", palabra: "Listo", clase: "border-[var(--color-ok,#166534)] bg-[var(--color-hueso,#f1ece3)]", alerta: false },
  aviso: { icono: "advertencia", palabra: "Ojo", clase: "border-[var(--color-aviso,#7a4a00)] bg-[var(--color-aviso-fondo,#fff1d0)]", alerta: false },
  error: { icono: "advertencia", palabra: "Hubo un problema", clase: "border-[var(--color-emergencia,#b42318)] bg-[var(--color-hueso,#f1ece3)]", alerta: true },
  emergencia: { icono: "sos", palabra: "Emergencia", clase: "border-[var(--color-emergencia,#b42318)] bg-[var(--color-hueso,#f1ece3)]", alerta: true },
};

interface AvisoProps {
  variante?: VarianteAviso;
  /** Reemplaza la palabra por defecto ("Ojo", "Listo"...). */
  titulo?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Mensaje en linea. Solo `error` y `emergencia` se anuncian de inmediato (`role="alert"`);
 * los demas se leen en su lugar para no interrumpir a quien usa un lector de pantalla.
 */
export function Aviso({ variante = "info", titulo, children, className }: AvisoProps) {
  const datos = DATOS_AVISO[variante];
  return (
    <div
      role={datos.alerta ? "alert" : undefined}
      className={unir("flex gap-3 rounded-[16px] border-l-8 border-y border-r p-4 text-base", datos.clase, className)}
    >
      <Icono nombre={datos.icono} tamano={24} className="mt-0.5 shrink-0" />
      <div>
        <p className="font-bold">{titulo ?? datos.palabra}</p>
        <div>{children}</div>
      </div>
    </div>
  );
}
