"use client";

import { useEffect, useRef } from "react";
import { Aviso, Boton } from "../ui";
import { LineaEmergencia } from "../sos/LineaEmergencia";
import { resolverNumerosEmergencia } from "../../content/emergencia";
import { TEXTO_DEMO } from "./textos";

/**
 * Pantalla final en modo demostración (invariante 1): dice sin rodeos que NO se guardó nada y que
 * nadie va a ayudar. Aun así deja a mano el número de emergencia, por si alguien entró aquí de verdad.
 */
export function ConfirmacionDemo({ onReiniciar }: { onReiniciar: () => void }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus();
  }, []);
  return (
    <main id="contenido" className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-8 sm:px-6">
      <h1 ref={titulo} tabIndex={-1} className="text-2xl font-bold outline-none">
        {TEXTO_DEMO.titulo}
      </h1>
      <Aviso variante="aviso" titulo="Demostración">
        <p>{TEXTO_DEMO.nadaSeGuardo}</p>
        <p className="mt-1">{TEXTO_DEMO.nadieVa}</p>
      </Aviso>
      <LineaEmergencia numeros={resolverNumerosEmergencia("CO")} />
      <Boton variante="secundario" anchoCompleto onClick={onReiniciar}>
        {TEXTO_DEMO.verOtra}
      </Boton>
    </main>
  );
}
