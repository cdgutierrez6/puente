"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Boton } from "@/components/ui";
import { enviarRespuestaRapida } from "@/components/seguimiento-v2/enviarRespuesta";
import { MENSAJE_SOLO_RESPUESTAS_DE_PRUEBA, RESPUESTAS_ORG_FICTICIAS } from "@/core/demo/respuestas-ficticias";

/** Panel de ejemplo, caso de un visitante: la organización responde solo con frases fijas (ADR-0010). */
export function RespuestasOrgDePrueba({ sesionId }: { sesionId: string }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  async function enviar(cuerpo: string) {
    setEnviando(true);
    setError("");
    const r = await enviarRespuestaRapida(`/api/panel/relay/${sesionId}`, sesionId, { cuerpo });
    if (r.ok) router.refresh();
    else setError(r.error ?? "No se pudo enviar. Vuelve a cargar la página.");
    setEnviando(false);
  }

  return (
    <div className="mt-3">
      <p className="text-sm text-gray-700">{MENSAJE_SOLO_RESPUESTAS_DE_PRUEBA}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {RESPUESTAS_ORG_FICTICIAS.map((r) => (
          <li key={r.id}>
            <Boton variante="secundario" anchoCompleto cargando={enviando} onClick={() => enviar(r.cuerpo)}>
              {r.cuerpo}
            </Boton>
          </li>
        ))}
      </ul>
      <p role="alert" className="mt-2 text-sm font-semibold">
        {error}
      </p>
    </div>
  );
}
