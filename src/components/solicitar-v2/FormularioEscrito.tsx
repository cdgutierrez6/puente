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
export function FormularioEscrito({ modoDemo, enviaEjemplo = false, paisInicial }: { modoDemo: boolean; enviaEjemplo?: boolean; paisInicial?: string }) {
  const [pais, setPais] = useState<Respuestas["pais"]>(() => paisInicialDesdeParametro(paisInicial));
  const enColombia = estaEnColombia({ ...RESPUESTAS_INICIALES, pais });

  useEffect(() => {
    publicarPaisDelAsistente(pais, window, fijarPaisActivo);
  }, [pais]);
  useEffect(() => () => retirarPaisDelAsistente(fijarPaisActivo), []);

  return (
    <FormularioSolicitud
      modoDemo={modoDemo}
      sinGuardar={modoDemo}
      enviaEjemplo={enviaEjemplo}
      antesDelTitulo={
        // `gap` y no margen: cuando el segundo enlace baja de línea queda alineado con el primero.
        <p className="-mt-4 mb-2 flex flex-wrap gap-x-4">
          <Link href={hrefConPais(HREF_ASISTENTE, pais)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
            {TEXTO_WIZARD.volverAElegir}
          </Link>
          {modoDemo && (
            <Link href={hrefConPais(RUTA_CASO_EJEMPLO, pais)} prefetch={false} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
              {ENLACE_CASO_EJEMPLO}
            </Link>
          )}
        </p>
      }
      lugar={{
        selectorPais: <SelectorLugar nombre="pais" etiqueta={TEXTO_LUGAR_PASO.pais} opciones={OPCIONES_PAIS} valor={pais} onCambio={setPais} />,
        fueraDeColombia: enColombia ? null : <FueraDeColombia pais={pais} />,
      }}
    />
  );
}
