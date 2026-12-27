"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ENLACE_CASO_EJEMPLO, RUTA_CASO_EJEMPLO } from "../../core/demo/caso-ejemplo";
import { SelectorLugar } from "../lugar";
import { fijarPaisActivo } from "../shell-v2/pais-activo";
import { FormularioSolicitud } from "../solicitar/FormularioSolicitud";
import { FueraDeColombia } from "./FueraDeColombia";
import { HREF_ASISTENTE } from "./formulario";
import { hrefConPais, paisInicialDesdeParametro, publicarPaisDelAsistente, retirarPaisDelAsistente } from "./pais-en-url";
import { OPCIONES_PAIS, RESPUESTAS_INICIALES, estaEnColombia, type Respuestas } from "./respuestas";
import { TEXTO_LUGAR_PASO, TEXTO_WIZARD } from "./textos";

/**
 * "Escribir en vez de elegir" en v2: el formulario escrito de siempre más el mismo país del asistente
 * (misma lista, misma pantalla de fuera de Colombia y el mismo número en la barra).
 */
export function FormularioEscrito({ modoDemo, paisInicial }: { modoDemo: boolean; paisInicial?: string }) {
  const [pais, setPais] = useState<Respuestas["pais"]>(() => paisInicialDesdeParametro(paisInicial));
  const enColombia = estaEnColombia({ ...RESPUESTAS_INICIALES, pais });

  useEffect(() => {
    publicarPaisDelAsistente(pais, window, fijarPaisActivo);
  }, [pais]);
  useEffect(() => () => retirarPaisDelAsistente(fijarPaisActivo), []);

  return (
    <>
      <p className="mx-auto w-full max-w-md px-5 pt-4">
        <Link href={hrefConPais(HREF_ASISTENTE, pais)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
          {TEXTO_WIZARD.volverAElegir}
        </Link>
        {modoDemo && (
          <Link href={hrefConPais(RUTA_CASO_EJEMPLO, pais)} prefetch={false} className="ml-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
            {ENLACE_CASO_EJEMPLO}
          </Link>
        )}
      </p>
      <FormularioSolicitud
        modoDemo={modoDemo}
        sinGuardar={modoDemo}
        lugar={{
          selectorPais: <SelectorLugar nombre="pais" etiqueta={TEXTO_LUGAR_PASO.pais} opciones={OPCIONES_PAIS} valor={pais} onCambio={setPais} />,
          fueraDeColombia: enColombia ? null : <FueraDeColombia pais={pais} />,
        }}
      />
    </>
  );
}
