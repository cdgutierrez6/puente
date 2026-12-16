"use client";

import { useState } from "react";
import { Aviso, Boton } from "@/components/ui";

/**
 * Simulacro de /sos para el modo demo: sirve para ENSAYAR el recorrido, no para pedir ayuda.
 *
 * Garantías (las vigila un test que lee el código fuente de este archivo y busca llamadas de red,
 * almacenamiento del navegador, sensores y enlaces de teléfono):
 *  - sin red: ninguna petición a servidores;
 *  - sin persistencia: nada se guarda en el navegador;
 *  - sin sensores: no pide la ubicación del teléfono (el código de ejemplo es fijo);
 *  - sin llamadas: ningún enlace de marcado, para que nadie llame por accidente a un número real
 *    durante un ejercicio. Los números van como texto.
 *
 * Por qué el rótulo es una franja fija y no un aviso que se pueda cerrar: quien llegue a una
 * captura de pantalla de este recorrido debe poder ver, sin contexto, que era un ejercicio.
 * Tampoco usa el rojo de emergencia: el rojo es solo para una emergencia de verdad.
 */

/** Código de ejemplo, escrito a mano. No se calcula con la ubicación de nadie. */
export const CODIGO_UBICACION_EJEMPLO = "67H7+XX Ejemplo";

export const ROTULO_EJERCICIO = "EJERCICIO: esto no es una emergencia real";
export const TEXTO_EJERCICIO_NO_GUARDA =
  "Este ejercicio no envía nada ni guarda nada. Nadie recibe ningún aviso.";

interface PasoSimulacro {
  titulo: string;
  /** Texto que explica el paso. Sin promesas de rescate ni de tiempos. */
  cuerpo: string;
  /** Lo que se vería en el teléfono, rotulado como ejemplo. */
  ejemplo?: string;
}

export const PASOS_SIMULACRO: readonly PasoSimulacro[] = [
  {
    titulo: "Primero, llama a la línea de emergencias",
    cuerpo:
      "En Colombia el número es el 123. Si estuvieras en peligro de verdad, esta sería la primera cosa que harías, antes que cualquier otra.",
    ejemplo: "Llamar al 123 (ejemplo: aquí no se marca nada)",
  },
  {
    titulo: "Después, avisa a alguien de confianza",
    cuerpo:
      "Puedes mandarle tu ubicación por mensaje. En esta página el mensaje lo envías tú desde tu teléfono; Puente no lo recibe.",
    ejemplo: `Estoy en ${CODIGO_UBICACION_EJEMPLO}. Ya llamé al 123.`,
  },
  {
    titulo: "Qué NO pasa con Puente",
    cuerpo:
      "Puente no reemplaza la línea de emergencias y no puede asegurar que alguien te responda. Por eso la llamada va primero.",
  },
];

/** Avanza o retrocede sin salirse de los pasos. Pura, para poder probarla sin pantalla. */
export function moverPaso(actual: number, delta: 1 | -1, total: number = PASOS_SIMULACRO.length): number {
  return Math.min(Math.max(actual + delta, 0), total - 1);
}

export function SimulacroDemo() {
  const [indice, setIndice] = useState(0);
  const paso = PASOS_SIMULACRO[indice];
  const esUltimo = indice === PASOS_SIMULACRO.length - 1;

  return (
    <section aria-labelledby="titulo-simulacro" className="space-y-4">
      <div className="rounded-[16px] border-2 border-dashed border-current p-3 text-center font-bold" role="note">
        {ROTULO_EJERCICIO}
      </div>

      <h2 id="titulo-simulacro" className="text-xl font-bold">
        Ensayo del recorrido
      </h2>

      <p className="text-base" aria-live="polite">
        Paso {indice + 1} de {PASOS_SIMULACRO.length}
      </p>

      <div className="space-y-3">
        <h3 className="text-lg font-bold">{paso.titulo}</h3>
        <p className="text-base">{paso.cuerpo}</p>
        {paso.ejemplo && (
          <p className="rounded-[12px] border border-current p-3 text-base">
            <span className="font-bold">Ejemplo: </span>
            {paso.ejemplo}
          </p>
        )}
      </div>

      <Aviso variante="info" titulo="Es un ejercicio">
        {TEXTO_EJERCICIO_NO_GUARDA}
      </Aviso>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Boton
          variante="secundario"
          tamano="grande"
          anchoCompleto
          disabled={indice === 0}
          onClick={() => setIndice((i) => moverPaso(i, -1))}
        >
          Atrás
        </Boton>
        {esUltimo ? (
          <Boton variante="primario" tamano="grande" anchoCompleto onClick={() => setIndice(0)}>
            Repetir el ejercicio
          </Boton>
        ) : (
          <Boton variante="primario" tamano="grande" anchoCompleto onClick={() => setIndice((i) => moverPaso(i, 1))}>
            Siguiente
          </Boton>
        )}
      </div>
    </section>
  );
}
