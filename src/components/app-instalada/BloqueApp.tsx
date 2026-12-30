"use client";

import { useState, useSyncExternalStore } from "react";
import { useHrefConPais } from "@/components/shell-v2/useNumeroDelShell";
import { Boton } from "@/components/ui";
import { NADIE_RESPONDE, ROTULO_PROYECTO } from "@/content/aviso-proyecto";
import { modoInstalar, pedirInstalacion, suscribirInstalacion } from "./instalacion";
import { BOTON_INSTALAR, ENLACE_AJUSTES, PASOS_IOS, RUTA_EN_TU_CELULAR, TEXTO_QUE_HACE_SIN_CONEXION, TEXTO_SIN_BOTON, TITULO_APP, TITULO_INSTALAR } from "./textos";

/**
 * "Instalar Puente en este celular". Va SIEMPRE después de llamar y de pedir ayuda, y en estilo
 * secundario: no compite con ellos. El botón no sale si ya corre instalada o el navegador no lo ofrece.
 * `conAjustes`: enlace a la pantalla de voz y país (se omite en esa misma pantalla).
 * `sinDatosReales`: quien instala lee ahí mismo que todavía no atiende emergencias.
 */
export function BloqueApp({ conAjustes = true, sinDatosReales = false }: { conAjustes?: boolean; sinDatosReales?: boolean }) {
  const modo = useSyncExternalStore(suscribirInstalacion, modoInstalar, () => "no" as const);
  const [verPasos, setVerPasos] = useState(false);
  const conPais = useHrefConPais();

  return (
    <section aria-labelledby="titulo-app" className="space-y-3">
      <h2 id="titulo-app" className="text-xl font-bold">
        {conAjustes ? TITULO_APP : TITULO_INSTALAR}
      </h2>
      {sinDatosReales && (
        <p className="text-base font-semibold">
          {ROTULO_PROYECTO}. {NADIE_RESPONDE}
        </p>
      )}
      {modo === "prompt" && (
        <Boton variante="secundario" tamano="grande" anchoCompleto onClick={pedirInstalacion}>
          {BOTON_INSTALAR}
        </Boton>
      )}
      {modo === "ios" && (
        <>
          <Boton variante="secundario" tamano="grande" anchoCompleto aria-expanded={verPasos} onClick={() => setVerPasos(!verPasos)}>
            {BOTON_INSTALAR}
          </Boton>
          {verPasos && (
            <>
              <ol className="list-decimal space-y-1 pl-6 text-base">
                {PASOS_IOS.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ol>
              <p className="text-base">{TEXTO_SIN_BOTON}</p>
            </>
          )}
        </>
      )}
      {modo === "manual" && <p className="text-base">{TEXTO_SIN_BOTON}</p>}
      <p className="text-base">{TEXTO_QUE_HACE_SIN_CONEXION}</p>
      {conAjustes && (
        <p className="text-base">
          <a className="inline-flex min-h-11 items-center underline underline-offset-2" href={conPais(RUTA_EN_TU_CELULAR)}>
            {ENLACE_AJUSTES}
          </a>
        </p>
      )}
    </section>
  );
}
