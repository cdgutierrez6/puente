"use client";

import Link from "@/components/shell-v2/EnlaceConPais";
import { useActionState, useState, useSyncExternalStore } from "react";
import { entrarComoDemo } from "@/app/(auth)/ingresar/demo-acciones";
import type { ResultadoAccion } from "@/app/panel/acciones";
import { CLAVE_PASO_RECORRIDO, hashDePaso, indiceDePaso } from "./estado";
import type { PasoRecorrido } from "./pasos";

/**
 * Recorrido guiado de 60 s: 5 pasos con progreso, "Saltar" y enlace profundo (`#paso-N`).
 * Sin dependencias: el estado vive en el hash de la URL, que es lo que lo hace enlazable y
 * permite que otras páginas (VolverAlRecorrido) devuelvan a la persona al mismo paso.
 *
 * Los pasos llegan ya calculados por el servidor (ver pasos.ts); si la entrada de ejemplo no
 * está disponible, el servidor simplemente no incluye el paso 3.
 */

const EVENTO_HASH = "hashchange";

function suscribirseAlHash(avisar: () => void): () => void {
  window.addEventListener(EVENTO_HASH, avisar);
  return () => window.removeEventListener(EVENTO_HASH, avisar);
}

/** Hash actual; en el servidor es "" (la primera pintura siempre es el paso 1, sin desajuste). */
const leerHash = (): string => window.location.hash;
const hashEnServidor = (): string => "";

export function RecorridoDemo({ pasos }: { pasos: readonly PasoRecorrido[] }) {
  const hash = useSyncExternalStore(suscribirseAlHash, leerHash, hashEnServidor);
  const [omitido, setOmitido] = useState(false);

  const actual = indiceDePaso(hash, pasos.length) ?? 0;
  const paso = pasos[actual];
  if (!paso) return null;

  function irA(indice: number) {
    const numero = indice + 1;
    // replaceState no dispara `hashchange`: se emite a mano para que useSyncExternalStore relea.
    window.history.replaceState(null, "", hashDePaso(numero));
    window.dispatchEvent(new Event(EVENTO_HASH));
    try {
      window.sessionStorage.setItem(CLAVE_PASO_RECORRIDO, String(numero));
    } catch {
      // Almacenamiento bloqueado (modo privado estricto): el recorrido sigue, solo se pierde "Volver".
    }
  }

  if (omitido) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-tarjeta border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm text-gray-700">Saltaste el recorrido de 60 segundos.</p>
        <button
          type="button"
          onClick={() => setOmitido(false)}
          className="inline-flex min-h-11 items-center rounded-control border border-gray-900 px-4 text-sm font-semibold hover:bg-gray-100"
        >
          Volver al recorrido
        </button>
      </div>
    );
  }

  const esUltimo = actual === pasos.length - 1;

  return (
    <section
      aria-labelledby="recorrido-titulo"
      className="rounded-tarjeta border border-gray-200 bg-white p-5 shadow-elev-2 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="recorrido-titulo" className="text-xl font-bold tracking-tight sm:text-2xl">
          Recorre Puente en 60 segundos
        </h2>
        <button
          type="button"
          onClick={() => setOmitido(true)}
          className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-gray-700 underline underline-offset-2 hover:bg-gray-100"
        >
          Saltar
        </button>
      </div>

      <div
        role="progressbar"
        aria-label="Progreso del recorrido"
        aria-valuemin={1}
        aria-valuemax={pasos.length}
        aria-valuenow={actual + 1}
        aria-valuetext={`Paso ${actual + 1} de ${pasos.length}`}
        className="mt-4 h-2 overflow-hidden rounded-full bg-gray-200"
      >
        {/* El relleno toma el color del TEXTO de marca: mismo rojo en claro y uno claro en oscuro,
            donde el rojo sólido no llega a 3:1 contra la pista (WCAG 1.4.11). */}
        <div
          className="h-full rounded-full bg-current text-marca transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${((actual + 1) / pasos.length) * 100}%` }}
        />
      </div>

      <ol className="mt-4 flex flex-wrap gap-2" aria-label="Pasos del recorrido">
        {pasos.map((p, i) => (
          <li key={p.clave}>
            <button
              type="button"
              onClick={() => irA(i)}
              aria-current={i === actual ? "step" : undefined}
              aria-label={`Paso ${i + 1}: ${p.titulo}`}
              className={`inline-flex size-11 items-center justify-center rounded-full border text-sm font-bold ${
                i === actual
                  ? "border-marca bg-marca text-white"
                  : i < actual
                    ? "border-gray-900 bg-gray-900 text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {i + 1}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-5" aria-live="polite">
        <p className="text-sm font-semibold text-marca">
          Paso {actual + 1} de {pasos.length}
        </p>
        <h3 className="mt-1 text-lg font-bold sm:text-xl">{paso.titulo}</h3>
        <p className="mt-2 max-w-prose text-gray-700">{paso.descripcion}</p>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        {paso.clave === "entrar" ? <EntrarComoEjemplo etiqueta={paso.etiquetaAccion} /> : <AccionDePaso paso={paso} />}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-gray-200 pt-4">
        <button
          type="button"
          onClick={() => irA(actual - 1)}
          disabled={actual === 0}
          className="inline-flex min-h-11 items-center rounded-control px-4 text-sm font-semibold text-gray-800 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent"
        >
          Anterior
        </button>
        <button
          type="button"
          onClick={() => irA(actual + 1)}
          disabled={esUltimo}
          className="inline-flex min-h-11 items-center rounded-control px-4 text-sm font-semibold text-gray-800 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent"
        >
          Siguiente
        </button>
      </div>
    </section>
  );
}

const CLASE_ACCION_PRIMARIA =
  "inline-flex min-h-12 items-center justify-center rounded-control bg-marca px-6 text-base font-semibold text-white shadow-elev-1 hover:bg-marca-oscuro disabled:cursor-wait disabled:opacity-70";

function AccionDePaso({ paso }: { paso: PasoRecorrido }) {
  // Enlace de navegación normal: el recorrido continúa donde la persona lo deja (hash + "Volver").
  return (
    <Link href={paso.href} className={CLASE_ACCION_PRIMARIA}>
      {paso.etiquetaAccion}
    </Link>
  );
}

/** Paso 3: la credencial nunca pasa por el cliente; la server action la lee del entorno. */
function EntrarComoEjemplo({ etiqueta }: { etiqueta: string }) {
  const [resultado, accion, pendiente] = useActionState<ResultadoAccion | null>(() => entrarComoDemo(), null);
  return (
    <form action={accion} className="flex flex-col gap-2">
      <button type="submit" disabled={pendiente} className={CLASE_ACCION_PRIMARIA}>
        {pendiente ? "Entrando…" : etiqueta}
      </button>
      {resultado && !resultado.ok && (
        <p role="alert" className="text-sm font-medium text-red-800">
          {resultado.error}
        </p>
      )}
    </form>
  );
}
