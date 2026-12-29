"use client";

import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { LineaEmergenciaDelLugar } from "@/components/sos/LineaEmergenciaDelLugar";
import { NADIE_RESPONDE, PENDIENTE_PARA_CASOS_REALES, ROTULO_PROYECTO } from "@/content/aviso-proyecto";
import Link from "@/components/shell-v2/EnlaceConPais";
import { useEffect, useRef, useState } from "react";
import { enlaceSeguimiento } from "./texto";

export interface ResultadoSolicitud {
  casoId: string;
  prioridadNivel: string;
  categorias: string[];
  fuenteTriage: string;
  seguimientoToken?: string;
}

const PRIORIDAD_HUMANA: Record<string, string> = {
  CRITICO: "Crítica — la marcamos como riesgo para la vida.",
  ALTO: "Alta — se revisa antes que otras. No podemos asegurar cuándo recibirás respuesta.",
  MEDIO: "Media.",
  INFORMATIVO: "Informativa.",
};

/** Sin datos reales nadie revisa nada: la prioridad se muestra como lo que es, un cálculo por reglas. */
const PRIORIDAD_CALCULADA: Record<string, string> = {
  CRITICO: "Crítica",
  ALTO: "Alta",
  MEDIO: "Media",
  INFORMATIVO: "Informativa",
};

type EstadoCopia = "inicial" | "copiado" | "fallo";

/**
 * Confirmación tras enviar. Conserva lo que ya hacía la pantalla: el foco pasa al título para que el
 * lector de pantalla anuncie el resultado (WCAG 4.1.3), el aviso del 123 sale como alerta si la
 * prioridad es crítica y el enlace de seguimiento es la credencial de la víctima.
 *
 * Sin datos reales (`modoDemo`) la pantalla empieza por el número de emergencia, dice que nadie va a
 * responder y enlaza el panel de ejemplo: no anuncia coordinadores ni esperas que no existen.
 */
export function Confirmacion({
  resultado,
  modoDemo,
  antesDelTitulo,
}: {
  resultado: ResultadoSolicitud;
  modoDemo: boolean;
  antesDelTitulo?: React.ReactNode;
}) {
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const [copia, setCopia] = useState<EstadoCopia>("inicial");

  useEffect(() => {
    tituloRef.current?.focus();
  }, []);

  async function copiarEnlace() {
    if (!resultado.seguimientoToken) return;
    try {
      await navigator.clipboard.writeText(enlaceSeguimiento(window.location.origin, resultado.seguimientoToken));
      setCopia("copiado");
    } catch {
      // Sin permiso de portapapeles (o sin HTTPS): se avisa y el enlace sigue visible para copiarlo a mano.
      setCopia("fallo");
    }
  }

  return (
    <main id="contenido" className="mx-auto max-w-md px-5 py-10">
      {antesDelTitulo}
      {modoDemo && (
        <div className="mb-4">
          <LineaEmergenciaDelLugar />
        </div>
      )}
      <div role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-900">
        <h1 ref={tituloRef} tabIndex={-1} className="text-2xl font-bold outline-none">
          {modoDemo ? "Solicitud ficticia registrada" : "Recibimos tu solicitud 🤍"}
        </h1>
        {modoDemo ? (
          <>
            <p className="mt-2 rounded-lg bg-amber-100 p-3 text-sm font-semibold text-amber-950">
              {ROTULO_PROYECTO}. {NADIE_RESPONDE}
            </p>
            <p className="mt-2 text-sm">
              Prioridad calculada por las reglas:{" "}
              <strong>{PRIORIDAD_CALCULADA[resultado.prioridadNivel] ?? resultado.prioridadNivel}</strong>. El caso se
              borra en el reinicio diario y su enlace vence a las 24 horas.
            </p>
            <p className="mt-2 text-sm">{PENDIENTE_PARA_CASOS_REALES}</p>
            <p className="mt-2 text-sm">
              <Link href="/demo/panel" className="inline-flex min-h-11 items-center font-semibold underline">
                Verla en el panel de ejemplo
              </Link>
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm">
            Un coordinador humano la revisará. Prioridad:{" "}
            <strong>{PRIORIDAD_HUMANA[resultado.prioridadNivel] ?? resultado.prioridadNivel}</strong>
          </p>
        )}

        {!modoDemo && resultado.prioridadNivel === "CRITICO" && (
          <p role="alert" className="mt-3 rounded-lg bg-red-700 p-3 text-sm font-semibold text-white">
            Si el peligro es AHORA, no esperes:{" "}
            llama al <EnlaceEmergenciaDelLugar className="underline" />.
          </p>
        )}

        {!modoDemo && (
          <>
        <p className="mt-4 text-sm">Mientras esperas:</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-emerald-900">
          <li>Mantén la calma y protégete de las réplicas.</li>
          <li>Si puedes, ahorra batería y usa mensajes de texto.</li>
          <li>
            Consulta la{" "}
            <Link href="/recursos" className="underline">
              guía de seguridad y las líneas de emergencia
            </Link>
            .
          </li>
        </ul>
          </>
        )}

        {resultado.seguimientoToken ? (
          <div className="mt-4">
            <p className="text-sm font-medium">
              {modoDemo ? "Tu código de seguimiento:" : "Sigue tu caso y habla con quien te ayude aquí:"}
            </p>
            {modoDemo && (
              <p className="mt-1 break-all rounded-lg bg-white/70 p-3 font-mono text-sm">{resultado.seguimientoToken}</p>
            )}
            <a
              href={`/seguimiento/${resultado.seguimientoToken}`}
              className="mt-1 flex min-h-11 items-center justify-center break-all rounded-lg bg-white px-3 py-3 text-center text-sm font-semibold text-emerald-900 underline"
            >
              Abrir mi seguimiento
            </a>
            <button
              type="button"
              onClick={copiarEnlace}
              className="mt-2 min-h-11 w-full rounded-lg border border-emerald-700 bg-transparent px-3 text-sm font-semibold text-emerald-900"
            >
              Copiar enlace
            </button>
            <p role="status" className="mt-1 min-h-5 text-sm font-medium">
              {copia === "copiado" && "Enlace copiado. Guárdalo en un lugar privado."}
              {copia === "fallo" && "No se pudo copiar. Mantén pulsado «Abrir mi seguimiento» y copia el enlace."}
            </p>
            <p className="mt-2 text-xs text-emerald-900">
              Guarda este enlace: es privado y te permite volver desde este u otro dispositivo. Lo
              guardamos en este dispositivo automáticamente.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-4 text-sm">
              {modoDemo ? "Identificador de la solicitud (no abre seguimiento):" : "Guarda este código para hacer seguimiento:"}
            </p>
            <p className="mt-1 break-all rounded-lg bg-white/70 p-3 font-mono text-xs">{resultado.casoId}</p>
            <p className="mt-2 text-xs text-emerald-900">Lo guardamos en este dispositivo automáticamente.</p>
          </>
        )}
      </div>
    </main>
  );
}
