"use client";

import { useState } from "react";
import { BOTON } from "@/components/panel/estilos";
import { interpretarRespuestaRevelar, type ResultadoRevelar } from "@/components/panel/revelar";

/**
 * Botón que revela el contacto vía el endpoint auditado y muestra el resultado en línea.
 * Pensado para vivir dentro del menú "Más acciones" de una tarjeta: ocupa todo el ancho de la fila.
 * El resultado va en una región `aria-live` que existe desde el primer render, para que el lector
 * de pantalla lo anuncie al llegar.
 */
export function RevelarContacto({ casoId, reclamoId }: { casoId: string; reclamoId: string }) {
  const [res, setRes] = useState<ResultadoRevelar | null>(null);
  const [cargando, setCargando] = useState(false);

  async function revelar() {
    setCargando(true);
    try {
      const r = await fetch("/api/panel/revelar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ casoId, reclamoId }),
      });
      const cuerpo: unknown = await r.json().catch(() => null);
      setRes(interpretarRespuestaRevelar(r.status, cuerpo));
    } catch {
      setRes({ ok: false, mensaje: "No hay conexión. Inténtalo de nuevo." });
    } finally {
      setCargando(false);
    }
  }

  return (
    <div aria-live="polite" className="w-full">
      {res?.ok && res.tipo === "DIRECTO" && (
        <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
          <span aria-hidden="true">📞 </span>
          <a href={`tel:${res.telefono}`} className="font-bold underline">
            {res.telefono}
          </a>
          {res.direccionExacta ? ` · ${res.direccionExacta}` : ""}
        </p>
      )}
      {res?.ok && res.tipo === "MEDIADO" && (
        <a href={res.urlHiloPanel} className={`${BOTON.exito} w-full`}>
          <span aria-hidden="true">💬 </span>Abrir hilo de contacto
        </a>
      )}
      {res && !res.ok && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">{res.mensaje}</p>}
      {(!res || !res.ok) && (
        <button type="button" onClick={revelar} disabled={cargando} className={`${BOTON.menu} ${res ? "mt-1" : ""}`}>
          {cargando ? "Consultando…" : res ? "Reintentar ver contacto" : "Ver contacto"}
        </button>
      )}
    </div>
  );
}
