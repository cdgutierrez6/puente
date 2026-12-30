"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Boton } from "@/components/ui";
import { AVISO_RESPUESTA_DE_PRUEBA } from "@/core/demo/caso-ejemplo";
import {
  MENSAJE_VISITANTE_SOLO_RESPUESTAS_FIJAS,
  RESPUESTAS_VISITANTE_FICTICIAS,
} from "@/core/demo/respuestas-ficticias";
import { enviarRespuestaRapida } from "./enviarRespuesta";
import { RESPUESTAS_RAPIDAS, TEXTO_RESPUESTAS_FICTICIAS, TEXTO_RESPUESTAS_RAPIDAS } from "./textos";

type Estado = "reposo" | "enviando" | "enviado" | "probado" | "error";

/**
 * Botones de respuesta rápida para quien no puede o no quiere teclear (batería, nervios, señal).
 * Solo se pinta en conversaciones ABIERTAS: el servidor rechazaría las demás.
 */
export function RespuestasRapidas({
  endpoint,
  sesionId,
  soloPrueba = false,
  ficticio = false,
  soloFijas = false,
}: {
  endpoint: string;
  sesionId: string;
  soloPrueba?: boolean;
  /** Sin datos reales: los textos no hablan de ninguna organización. */
  ficticio?: boolean;
  /** Caso de un visitante: estos botones son la única forma de responder y se explica por qué. */
  soloFijas?: boolean;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>("reposo");

  const textos = ficticio ? TEXTO_RESPUESTAS_FICTICIAS : TEXTO_RESPUESTAS_RAPIDAS;

  const respuestas = soloFijas ? RESPUESTAS_VISITANTE_FICTICIAS : RESPUESTAS_RAPIDAS;

  async function responder(respuesta: (typeof respuestas)[number]) {
    if (soloPrueba) return setEstado("probado");
    setEstado("enviando");
    const r = await enviarRespuestaRapida(endpoint, sesionId, respuesta);
    setEstado(r.ok ? "enviado" : "error");
    if (r.ok) router.refresh(); // vuelve a pedir el hilo para que se vea el mensaje nuevo
  }

  return (
    <div className="mt-3">
      <p className="text-sm font-semibold">{TEXTO_RESPUESTAS_RAPIDAS.titulo}</p>
      {/* La ayuda dice que se envía a la organización: en el ejemplo sería mentira. */}
      {!soloPrueba && <p className="text-sm text-gray-700">{textos.ayuda}</p>}
      {soloFijas && <p className="text-sm text-gray-700">{MENSAJE_VISITANTE_SOLO_RESPUESTAS_FIJAS}</p>}
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {respuestas.map((r) => (
          <Boton key={r.id} variante="secundario" cargando={estado === "enviando"} onClick={() => responder(r)}>
            {r.etiqueta}
          </Boton>
        ))}
      </div>
      {/* role=status y role=alert viven siempre en el DOM vacíos para que el lector anuncie el cambio. */}
      <p role="status" className="mt-2 text-sm">
        {estado === "enviado" ? textos.enviado : ""}
        {estado === "probado" ? AVISO_RESPUESTA_DE_PRUEBA : ""}
      </p>
      <p role="alert" className="text-sm font-semibold">
        {estado === "error" ? TEXTO_RESPUESTAS_RAPIDAS.error : ""}
      </p>
    </div>
  );
}
