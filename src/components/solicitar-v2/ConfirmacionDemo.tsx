"use client";

import Link from "../shell-v2/EnlaceConPais";
import { useEffect, useRef } from "react";
import { ENLACE_CASO_EJEMPLO, RUTA_CASO_EJEMPLO } from "../../core/demo/caso-ejemplo";
import { Aviso, Boton } from "../ui";
import { LineaEmergenciaDelLugar } from "../sos/LineaEmergenciaDelLugar";
import { TEXTO_DEMO } from "./textos";

/**
 * Pantalla final en modo demostración (invariante 1): dice sin rodeos que NO se guardó nada y que
 * nadie va a ayudar. Aun así deja a mano el número de emergencia, por si alguien entró aquí de verdad.
 */
export function ConfirmacionDemo({ onReiniciar, antesDelTitulo }: { onReiniciar: () => void; antesDelTitulo?: React.ReactNode }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Desde arriba: heredar el desplazamiento del último paso dejaba la cabecera a medias bajo la franja DEMO.
    window.scrollTo(0, 0);
    titulo.current?.focus();
  }, []);
  return (
    <main id="contenido" className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-8 sm:px-6">
      {antesDelTitulo}
      <h1 ref={titulo} tabIndex={-1} className="text-2xl font-bold outline-none">
        {TEXTO_DEMO.titulo}
      </h1>
      <Aviso variante="aviso" titulo={TEXTO_DEMO.rotulo}>
        <p>{TEXTO_DEMO.nadaSeGuardo}</p>
        <p className="mt-1">{TEXTO_DEMO.nadieVa}</p>
      </Aviso>
      <LineaEmergenciaDelLugar />
      <Boton variante="secundario" anchoCompleto onClick={onReiniciar}>
        {TEXTO_DEMO.verOtra}
      </Boton>
      {/* Esta pantalla solo existe en demo, donde el caso de ejemplo está sembrado: deja probar lo que viene después. */}
      <Link href={RUTA_CASO_EJEMPLO} prefetch={false} className="inline-flex min-h-11 items-center justify-center font-semibold underline underline-offset-2">
        {ENLACE_CASO_EJEMPLO}
      </Link>
    </main>
  );
}
