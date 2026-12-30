"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AVISO_RESPUESTA_DE_PRUEBA } from "@/core/demo/caso-ejemplo";

const MOTIVOS: Record<string, string> = {
  RECLAMO_INACTIVO: "Esta conversación ya se cerró.",
  ORG_NO_APROBADA: "Tu organización no está habilitada para escribir.",
  CONSENTIMIENTO_RETIRADO: "La persona retiró su consentimiento; la conversación se cerró.",
  PII_PURGADA: "Esta conversación ya no está disponible.",
  SESION_EXPIRADA: "Esta conversación expiró.",
  NO_AUTORIZADO: "No puedes escribir en esta conversación.",
  SIN_SESION: "La conversación no existe.",
  CUERPO_INVALIDO: "Escribe un mensaje (máx. 2000 caracteres).",
  CASO_NO_VERIFICADO: "Este caso aún no está verificado, así que todavía no se puede abrir la conversación.",
  MENSAJE_BLOQUEADO: "Tu mensaje no se envió porque no cumple las reglas de Puente.",
};

/** Qué corregir cuando el filtro bloquea un mensaje (`razones` del core). */
const RAZONES: Record<string, string> = {
  URL_NO_PERMITIDA: "Quita los enlaces: solo se permiten los de entidades públicas (gov.co).",
  DATOS_DE_PAGO: "Quita los datos de pago: Puente nunca pide ni recibe dinero.",
  VERBO_DE_COBRO: "Quita las frases de cobro: la ayuda por Puente no se cobra.",
};

/**
 * Caja de envío de un mensaje de relay. Genérica: la org apunta a /api/panel/relay/[sesionId]
 * (sin `sesionId` en el body), la víctima a /api/seguimiento/[token] (con `sesionId`). Al enviar,
 * refresca el hilo (server component) para mostrar el mensaje nuevo.
 *
 * `soloPrueba` (sin datos reales): no hay petición; lo escrito se muestra solo a quien lo escribió.
 * `aviso` lo dice antes de escribir.
 */
export function RelayComposer({
  endpoint,
  sesionId,
  soloPrueba = false,
  aviso,
}: {
  endpoint: string;
  sesionId?: string;
  soloPrueba?: boolean;
  aviso?: string;
}) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prueba, setPrueba] = useState<string | null>(null);
  const router = useRouter();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const cuerpo = texto.trim();
    if (!cuerpo) return;
    if (soloPrueba) {
      setPrueba(cuerpo);
      setTexto("");
      return;
    }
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
        const base = MOTIVOS[j?.motivo] ?? j?.error ?? "No se pudo enviar el mensaje.";
        const razones = Array.isArray(j?.razones) ? j.razones.map((r: string) => RAZONES[r]).filter(Boolean) : [];
        setError([base, ...razones].join(" "));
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
      {aviso && <p className="text-sm text-gray-700">{aviso}</p>}
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={2000}
        rows={2}
        placeholder="Escribe un mensaje…"
        className="w-full rounded-lg border border-gray-300 p-3 text-base"
        aria-label="Mensaje"
      />
      {soloPrueba && (
        // role=status vive siempre en el DOM para que el lector anuncie la respuesta de prueba.
        <p role="status" className="whitespace-pre-wrap break-words text-sm">
          {prueba && (
            <>
              <span className="block rounded-lg border border-dashed border-gray-400 p-2">{prueba}</span>
              {AVISO_RESPUESTA_DE_PRUEBA}
            </>
          )}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando || texto.trim().length === 0}
        className="min-h-11 self-end rounded-lg bg-gray-900 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {enviando ? "Enviando…" : "Enviar"}
      </button>
    </form>
  );
}
