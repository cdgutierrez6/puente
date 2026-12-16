"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AvisoPlegable } from "../AvisoPlegable";
import { Aviso, Boton } from "../ui";
import { useUbicacion } from "../../lib/geoloc";
import { Confirmacion, type ResultadoSolicitud } from "../solicitar/Confirmacion";
import type { ErrorEnvio } from "../solicitar/validacion";
import { ContadorPasos } from "./ContadorPasos";
import { ConfirmacionDemo } from "./ConfirmacionDemo";
import { enviarSolicitud, guardarCredenciales, ubicacionDeEstado } from "./enviar";
import { HREF_FORMULARIO_ESCRITO } from "./formulario";
import { fijarPaisActivo } from "../shell-v2/pais-activo";
import { hrefConPais, paisInicialDesdeParametro, publicarPaisDelAsistente, retirarPaisDelAsistente } from "./pais-en-url";
import { PasoLugar } from "./PasoLugar";
import { PasoNecesidad } from "./PasoNecesidad";
import { PasoPersonas } from "./PasoPersonas";
import { PasoRevision } from "./PasoRevision";
import { PasoUbicacion } from "./PasoUbicacion";
import {
  PASO_LUGAR,
  PASO_NECESIDAD,
  PASO_PERSONAS,
  PASO_REVISION,
  PASO_UBICACION,
  PASO_DEL_BLOQUEO,
  RESPUESTAS_INICIALES,
  errorDelPaso,
  estaEnColombia,
  mensajeDeBloqueo,
  pasoAnterior,
  pasoSiguiente,
  type PasoWizard,
  type Respuestas,
} from "./respuestas";
import { TEXTO_DEMO, TEXTO_WIZARD as T } from "./textos";

type Final = { tipo: "demo" } | { tipo: "enviado"; datos: ResultadoSolicitud };

/**
 * Asistente para pedir ayuda (T3.6): lugar, necesidad, personas, ubicación, revisión y envío. Mismo
 * `POST /api/solicitudes` que el formulario escrito; la última pantalla es la confirmación. Son 6
 * pantallas; en demo son 5 porque no se pide ubicación ni teléfono y el contador no cuenta el paso 4.
 *
 * Caso simple en 3 pantallas: lugar -> necesidad -> revisión (el atajo "Enviar ya con esto" salta
 * personas y ubicación). Nada se guarda en el navegador mientras se llena: no hay borrador, así que
 * en una demo o en un teléfono compartido no queda rastro de lo elegido.
 *
 * `modoDemo` lo decide el servidor (PUENTE_MODO). En demo no se llama a la API ni se guarda nada.
 * `paisInicial` es `?pais=` de la URL (lo lee la página servidor): así, al recargar, el asistente y el
 * shell dicen lo mismo sin leer `window` en el render (evita desajuste de hidratación).
 */
export function WizardSolicitud({ modoDemo, paisInicial }: { modoDemo: boolean; paisInicial?: string }) {
  const [r, setR] = useState<Respuestas>(() => ({ ...RESPUESTAS_INICIALES, pais: paisInicialDesdeParametro(paisInicial) }));
  const [paso, setPaso] = useState<PasoWizard>(PASO_LUGAR);
  const [enfocar, setEnfocar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorEnvio, setErrorEnvio] = useState<ErrorEnvio | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [final, setFinal] = useState<Final | null>(null);
  const ubic = useUbicacion();
  // Clave de idempotencia estable: un reintento tras un corte de red no crea un segundo caso.
  const claveRef = useRef<string | null>(null);

  // Publica el país al shell (barra roja, aviso DEMO, "Llamar") por el store `pais-activo` y lo refleja en
  // `?pais=` para recarga/enlace. El shell lee el store, no la URL: `useSearchParams` no refleja un
  // `replaceState`. Depende también de `?pais=` para volver a escribirlo si la URL lo pierde con el país
  // aún elegido (enlace "Pedir ayuda" a /solicitar). Probado en `pais-en-url.test.ts`; que los efectos
  // existan, en `wizard-sincroniza-pais.test.ts`; el comportamiento real, en `e2e/v2/pais-shell.spec.ts`.
  const paisEnUrl = useSearchParams()?.get("pais") ?? null;
  useEffect(() => {
    publicarPaisDelAsistente(r.pais, window, fijarPaisActivo);
  }, [r.pais, paisEnUrl]);
  // Solo al desmontar (deps vacías): cambiar de país NO debe soltar el store, solo salir de /solicitar.
  useEffect(() => () => retirarPaisDelAsistente(fijarPaisActivo), []);

  const ubicacion = r.compartirUbicacion ? ubicacionDeEstado(ubic.estado) : null;

  const cambiar = useCallback((parcial: Partial<Respuestas>) => {
    setR((previas) => ({ ...previas, ...parcial }));
    setError(null);
  }, []);

  function irA(destino: PasoWizard) {
    setError(null);
    setPaso(destino);
    setEnfocar(true);
  }

  function avanzar() {
    const bloqueo = errorDelPaso(paso, r, modoDemo);
    if (bloqueo) return setError(bloqueo);
    irA(pasoSiguiente(paso, modoDemo));
  }

  function usarUbicacion() {
    cambiar({ compartirUbicacion: true });
    void ubic.solicitar();
  }

  async function enviar() {
    if (enviando) return;
    const bloqueo = errorDelPaso(PASO_REVISION, r, modoDemo);
    if (bloqueo) return setError(bloqueo);

    setEnviando(true);
    setErrorEnvio(null);
    if (!claveRef.current) claveRef.current = crypto.randomUUID();
    const resultado = await enviarSolicitud(r, { modoDemo, idempotencyKey: claveRef.current, ubicacion });
    setEnviando(false);

    switch (resultado.tipo) {
      case "demo":
        return setFinal({ tipo: "demo" });
      case "enviado":
        // El enlace de seguimiento es la credencial de la persona: se guarda aquí, no en el servidor.
        guardarCredenciales(resultado.datos, localStorage);
        return setFinal({ tipo: "enviado", datos: resultado.datos });
      case "no-enviado": {
        // Se llegó aquí por un camino raro (p. ej. recarga de estado): se vuelve al paso que corrige el problema.
        irA(PASO_DEL_BLOQUEO[resultado.motivo]);
        return setError(mensajeDeBloqueo(resultado.motivo));
      }
      case "error":
        if (resultado.error.renovarClave) claveRef.current = null;
        return setErrorEnvio(resultado.error);
    }
  }

  function reiniciar() {
    claveRef.current = null;
    setR(RESPUESTAS_INICIALES);
    setFinal(null);
    setErrorEnvio(null);
    irA(PASO_LUGAR);
  }

  if (final?.tipo === "enviado") return <Confirmacion resultado={final.datos} modoDemo={modoDemo} />;
  if (final?.tipo === "demo") return <ConfirmacionDemo onReiniciar={reiniciar} />;

  const enColombia = estaEnColombia(r);
  // Atajo del caso simple: con lugar y necesidad ya hay lo mínimo; personas y ubicación son opcionales.
  const puedeEnviarYa = paso === PASO_NECESIDAD && r.categorias.length > 0;

  return (
    <main id="contenido" className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 pt-6 pb-4 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">{T.titulo}</h1>
        <p className="text-base">{T.intro}</p>
        <p>
          <a href={hrefConPais(HREF_FORMULARIO_ESCRITO, r.pais)} className="inline-flex min-h-11 items-center text-base font-semibold underline underline-offset-2">
            {T.escribirEnVezDeElegir}
          </a>
        </p>
      </header>

      {modoDemo && (
        <Aviso variante="aviso" titulo="Demostración">
          {/* En celular se pliega, pero la advertencia clave ("no escribas datos reales") queda SIEMPRE a la vista
              como resumen: es el último recordatorio justo donde se escribe. En escritorio va entero, sin botón. */}
          <AvisoPlegable resumen={TEXTO_DEMO.aviso}>
            <p>{TEXTO_DEMO.aviso}</p>
            <p>{TEXTO_DEMO.sinUbicacionNiTelefono}</p>
          </AvisoPlegable>
        </Aviso>
      )}

      <ContadorPasos paso={paso} modoDemo={modoDemo} />

      {paso === PASO_LUGAR && <PasoLugar r={r} cambiar={cambiar} error={error} enfocar={enfocar} />}
      {paso === PASO_NECESIDAD && <PasoNecesidad r={r} cambiar={cambiar} error={error} enfocar={enfocar} />}
      {paso === PASO_PERSONAS && <PasoPersonas r={r} cambiar={cambiar} enfocar={enfocar} />}
      {paso === PASO_UBICACION && (
        <PasoUbicacion
          r={r}
          cambiar={cambiar}
          estado={ubic.estado}
          ubicacion={ubicacion}
          onUsarUbicacion={usarUbicacion}
          enfocar={enfocar}
        />
      )}
      {paso === PASO_REVISION && (
        <PasoRevision r={r} cambiar={cambiar} ubicacion={ubicacion} modoDemo={modoDemo} error={error} enfocar={enfocar} />
      )}

      {errorEnvio && (
        <div role="alert" className="rounded-[16px] border-2 border-[var(--color-linea,#6b665c)] p-4 text-base">
          <p className="font-semibold">{errorEnvio.general}</p>
          {errorEnvio.reintentable && (
            <Boton variante="secundario" className="mt-2" cargando={enviando} onClick={() => void enviar()}>
              {T.reintentar}
            </Boton>
          )}
        </div>
      )}

      {/* Pie fijo en el móvil: los botones siempre al alcance del pulgar. Se pega ENCIMA de la barra inferior
          (variable que fija BarraInferior); en md+ no hay barra y se pega al borde. */}
      <div className="sticky bottom-[var(--alto-barra-inferior,0px)] md:bottom-0 -mx-4 flex flex-col gap-2 bg-[var(--color-papel,#ffffff)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
        {paso === PASO_REVISION ? (
          <Boton tamano="grande" anchoCompleto cargando={enviando} onClick={() => void enviar()}>
            {enviando ? T.enviando : T.enviar}
          </Boton>
        ) : (
          (paso !== PASO_LUGAR || enColombia) && (
            <Boton tamano="grande" anchoCompleto onClick={avanzar}>
              {T.siguiente}
            </Boton>
          )
        )}
        {puedeEnviarYa && (
          <Boton variante="secundario" anchoCompleto onClick={() => irA(PASO_REVISION)}>
            {T.enviarYa}
          </Boton>
        )}
        {paso !== PASO_LUGAR && (
          <Boton variante="fantasma" anchoCompleto onClick={() => irA(pasoAnterior(paso, modoDemo))}>
            {T.atras}
          </Boton>
        )}
        <p role="status" aria-live="polite" className="sr-only">
          {enviando ? T.enviando : ""}
        </p>
      </div>
    </main>
  );
}
