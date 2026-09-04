"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const MOTIVOS: Record<string, string> = {
  RECLAMO_INACTIVO: "Esta conversación ya se cerró.",
  ORG_NO_APROBADA: "Tu organización no está habilitada para escribir.",
  CONSENTIMIENTO_RETIRADO: "La persona retiró su consentimiento; la conversación se cerró.",
  PII_PURGADA: "Esta conversación ya no está disponible.",
  SESION_EXPIRADA: "Esta conversación expiró.",
  NO_AUTORIZADO: "No puedes escribir en esta conversación.",
  SIN_SESION: "La conversación no existe.",
  CUERPO_INVALIDO: "Escribe un mensaje (máx. 2000 caracteres).",
};

/**
 * Caja de envío de un mensaje de relay. Genérica: la org apunta a /api/panel/relay/[sesionId]
 * (sin `sesionId` en el body), la víctima a /api/seguimiento/[token] (con `sesionId`). Al enviar,
 * refresca el hilo (server component) para mostrar el mensaje nuevo.
 */
export function RelayComposer({ endpoint, sesionId }: { endpoint: string; sesionId?: string }) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const cuerpo = texto.trim();
    if (!cuerpo) return;
    setEnviando(true);
    setError(null);
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cuerpo, ...(sesionId ? { sesionId } : {}) }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setError(MOTIVOS[j?.motivo] ?? j?.error ?? "No se pudo enviar el mensaje.");
        return;
      }
      setTexto("");
      router.refresh();
    } catch {
      setError("Fallo de red. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-3 flex flex-col gap-2">
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={2000}
        rows={2}
        placeholder="Escribe un mensaje…"
        className="w-full rounded-lg border border-gray-300 p-3 text-base"
        aria-label="Mensaje"
      />
      {error && (
        <p role="alert" className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando || texto.trim().length === 0}
        className="self-end rounded-lg bg-gray-900 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {enviando ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}
