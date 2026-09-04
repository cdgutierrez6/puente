"use client";

import { useState } from "react";

type Resultado =
  | { ok: true; tipo: "MEDIADO"; relaySessionId: string; urlHiloPanel: string }
  | { ok: true; tipo: "DIRECTO"; telefono: string; direccionExacta: string | null }
  | { ok: false; motivo: string };

const MOTIVOS: Record<string, string> = {
  SIN_RECLAMO_ACTIVO: "Reclama el caso primero para ver el contacto.",
  NIVEL_INSUFICIENTE: "Tu organización no tiene nivel para ver el contacto directo.",
  LIMITE_COSECHA: "Demasiadas consultas de contacto en poco tiempo. Espera un momento.",
  PII_PURGADA: "El contacto ya no está disponible.",
  CONSENTIMIENTO_RETIRADO: "La persona retiró su consentimiento; el contacto ya no está disponible.",
};

/** Botón que revela el contacto vía el endpoint auditado; muestra el resultado inline. */
export function RevelarContacto({ casoId, reclamoId }: { casoId: string; reclamoId: string }) {
  const [res, setRes] = useState<Resultado | null>(null);
  const [cargando, setCargando] = useState(false);

  async function revelar() {
    setCargando(true);
    try {
      const r = await fetch("/api/panel/revelar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ casoId, reclamoId }),
      });
      setRes((await r.json()).data);
    } catch {
      setRes({ ok: false, motivo: "SIN_RECLAMO_ACTIVO" });
    } finally {
      setCargando(false);
    }
  }

  if (res?.ok && res.tipo === "DIRECTO") {
    return (
      <span className="text-sm">
        📞 <strong>{res.telefono}</strong>
        {res.direccionExacta ? ` · ${res.direccionExacta}` : ""}
      </span>
    );
  }
  if (res?.ok && res.tipo === "MEDIADO") {
    return (
      <a
        href={res.urlHiloPanel}
        className="rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white"
      >
        💬 Abrir hilo de contacto
      </a>
    );
  }
  if (res && !res.ok) {
    return <span className="text-sm text-amber-700">{MOTIVOS[res.motivo] ?? "No disponible"}</span>;
  }

  return (
    <button
      onClick={revelar}
      disabled={cargando}
      className="rounded border border-gray-300 px-2 py-1 text-xs font-medium disabled:opacity-50"
    >
      {cargando ? "…" : "Ver contacto"}
    </button>
  );
}
