"use client";

import { useReducer, useState } from "react";
import { Boton, Campo } from "@/components/ui";
import {
  CHIPS_HERIDOS,
  CHIPS_PELIGROS,
  CHIPS_PERSONAS,
  CHIPS_RESPONDE,
} from "@/content/atrapado/chips";
import type { RespuestaHeridos } from "@/content/atrapado/plantillas-sms";
import type { ConsejoMostrable } from "@/content/guias/resolver";
import { AvisarConfianza } from "./AvisarConfianza";
import { GrupoDeChips } from "./GrupoDeChips";
import { ListaConsejos } from "./ListaConsejos";
import { ModoRemoto } from "./ModoRemoto";
import { DATOS_VACIOS, personasParaSms, reducirPaso, repartirConsejos, type DatosCerca, type Paso } from "./flujo";
import {
  AYUDA_DATOS,
  conNumero,
  ETIQUETA_HERIDOS,
  ETIQUETA_MUNICIPIO,
  ETIQUETA_PELIGROS,
  ETIQUETA_PERSONAS,
  ETIQUETA_REFERENCIA,
  ETIQUETA_RESPONDE,
  OPCION_PRESENTE,
  OPCION_REMOTO,
  PELIGROS_B0,
  PREGUNTA_B0,
  PREGUNTA_MODO,
  RESPUESTA_B0_NO,
  RESPUESTA_B0_SI,
  TEXTO_ALEJATE,
  TEXTO_B1_INTRO,
  TEXTO_B2_SIN_CONSEJOS,
  TEXTO_B3_INTRO,
  TEXTO_B4_SIN_CONSEJOS,
  TEXTO_NO_ENTRAR,
  TEXTO_VOLVER_A_EMPEZAR,
  TITULO_B0,
  TITULO_B1,
  TITULO_B2,
  TITULO_B3,
  TITULO_B4,
  TITULO_DATOS,
} from "./textos";

interface Props {
  /** Número de emergencia ya resuelto por el registro del país del evento. */
  numero: string;
  /** Consejos ya filtrados por `resolverConsejos` (lo firmado, y nada más). */
  consejos: readonly ConsejoMostrable[];
  /** Solo para pruebas: arrancar en un paso. En la app siempre empieza en "modo". */
  pasoInicial?: Paso;
}

/**
 * /sos/cerca. Una sola cosa por pantalla (quien lee está asustado y quizá con una mano). La
 * llamada NO está aquí: la pone la página ANTES de este componente, así es lo primero que se enfoca
 * en cada paso. El estado de datos vive solo en memoria: no se usa almacenamiento del navegador ni peticiones al servidor.
 */
export function FlujoCerca({ numero, consejos, pasoInicial = "modo" }: Props) {
  const [paso, despachar] = useReducer(reducirPaso, pasoInicial);
  const [datos, setDatos] = useState<DatosCerca>(DATOS_VACIOS);
  const cambiar = <K extends keyof DatosCerca>(k: K, v: DatosCerca[K]) => setDatos((a) => ({ ...a, [k]: v }));
  const etapas = repartirConsejos(consejos);
  const siguiente = () => despachar({ tipo: "siguiente" });

  switch (paso) {
    case "modo":
      return (
        <section aria-labelledby="t-modo" className="space-y-4">
          <h2 id="t-modo" className="text-2xl font-bold">
            {PREGUNTA_MODO}
          </h2>
          <Boton type="button" tamano="grande" anchoCompleto onClick={() => despachar({ tipo: "elegir-modo", modo: "presente" })}>
            {OPCION_PRESENTE}
          </Boton>
          <Boton type="button" variante="secundario" tamano="grande" anchoCompleto onClick={() => despachar({ tipo: "elegir-modo", modo: "remoto" })}>
            {OPCION_REMOTO}
          </Boton>
        </section>
      );

    case "b0":
      return (
        <section aria-labelledby="t-b0" className="space-y-4">
          <h2 id="t-b0" className="text-2xl font-bold">
            {TITULO_B0}
          </h2>
          <p className="text-lg">{PREGUNTA_B0}</p>
          <ul className="list-disc space-y-1 pl-6 text-lg">
            {PELIGROS_B0.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="text-lg font-semibold">{TEXTO_NO_ENTRAR}</p>
          <Boton type="button" tamano="grande" anchoCompleto onClick={() => despachar({ tipo: "responder-b0", hayPeligro: true })}>
            {RESPUESTA_B0_SI}
          </Boton>
          <Boton type="button" variante="secundario" tamano="grande" anchoCompleto onClick={() => despachar({ tipo: "responder-b0", hayPeligro: false })}>
            {RESPUESTA_B0_NO}
          </Boton>
        </section>
      );

    case "alejate":
      // Se detiene aquí a propósito: ni datos, ni consejos, ni compartir. Solo alejarse y llamar.
      return (
        <section aria-labelledby="t-alejate" className="space-y-4">
          <h2 id="t-alejate" className="text-2xl font-bold">
            {TEXTO_ALEJATE}
          </h2>
          <Boton type="button" variante="fantasma" onClick={() => despachar({ tipo: "reiniciar" })}>
            {TEXTO_VOLVER_A_EMPEZAR}
          </Boton>
        </section>
      );

    case "b1":
      return (
        <section aria-labelledby="t-b1" className="space-y-5">
          <h2 id="t-b1" className="text-2xl font-bold">
            {TITULO_B1}
          </h2>
          <p className="text-lg">{TEXTO_B1_INTRO}</p>
          <p className="text-lg font-semibold">{TEXTO_NO_ENTRAR}</p>
          <h3 className="text-xl font-bold">{TITULO_DATOS}</h3>
          <p className="text-base">{AYUDA_DATOS}</p>
          <GrupoDeChips leyenda={ETIQUETA_PERSONAS} opciones={CHIPS_PERSONAS} elegidos={datos.personas ? [datos.personas] : []} alCambiar={(ids) => cambiar("personas", ids[0])} />
          <GrupoDeChips leyenda={ETIQUETA_HERIDOS} opciones={CHIPS_HERIDOS} elegidos={datos.heridos ? [datos.heridos] : []} alCambiar={(ids) => cambiar("heridos", ids[0] as RespuestaHeridos | undefined)} />
          <GrupoDeChips multiple leyenda={ETIQUETA_PELIGROS} opciones={CHIPS_PELIGROS} elegidos={datos.peligros} alCambiar={(ids) => cambiar("peligros", ids)} />
          <GrupoDeChips leyenda={ETIQUETA_RESPONDE} opciones={CHIPS_RESPONDE} elegidos={datos.responde ? [datos.responde] : []} alCambiar={(ids) => cambiar("responde", ids[0])} />
          <Campo nombre="cerca-referencia" etiqueta={ETIQUETA_REFERENCIA} value={datos.referencia} maxLength={120} onChange={(e) => cambiar("referencia", e.target.value)} />
          <Campo nombre="cerca-municipio" etiqueta={ETIQUETA_MUNICIPIO} value={datos.municipio} maxLength={60} onChange={(e) => cambiar("municipio", e.target.value)} />
          <Boton type="button" tamano="grande" anchoCompleto onClick={siguiente}>
            Siguiente
          </Boton>
        </section>
      );

    case "b2":
      return (
        <section aria-labelledby="t-b2" className="space-y-5">
          <h2 id="t-b2" className="text-2xl font-bold">
            {TITULO_B2}
          </h2>
          <ListaConsejos consejos={etapas.mientrasLlega} sinConsejos={conNumero(TEXTO_B2_SIN_CONSEJOS, numero)} />
          <Boton type="button" tamano="grande" anchoCompleto onClick={siguiente}>
            Siguiente
          </Boton>
          <Boton type="button" variante="fantasma" onClick={() => despachar({ tipo: "anterior" })}>
            Atrás
          </Boton>
        </section>
      );

    case "b3":
      return (
        <section aria-labelledby="t-b3" className="space-y-5">
          <h2 id="t-b3" className="text-2xl font-bold">
            {TITULO_B3}
          </h2>
          <p className="text-base">{TEXTO_B3_INTRO}</p>
          <AvisarConfianza
            conUbicacion
            datos={{
              referencia: datos.referencia,
              municipio: datos.municipio,
              personas: personasParaSms(datos.personas),
              heridos: datos.heridos,
              numeroEmergencia: numero,
            }}
          />
          <Boton type="button" tamano="grande" anchoCompleto onClick={siguiente}>
            Siguiente
          </Boton>
          <Boton type="button" variante="fantasma" onClick={() => despachar({ tipo: "anterior" })}>
            Atrás
          </Boton>
        </section>
      );

    case "b4":
      return (
        <section aria-labelledby="t-b4" className="space-y-5">
          <h2 id="t-b4" className="text-2xl font-bold">
            {TITULO_B4}
          </h2>
          <ListaConsejos consejos={etapas.cuandoLleguen} sinConsejos={TEXTO_B4_SIN_CONSEJOS} />
          <Boton type="button" variante="fantasma" onClick={() => despachar({ tipo: "anterior" })}>
            Atrás
          </Boton>
        </section>
      );

    case "remoto":
      return <ModoRemoto numero={numero} alVolver={() => despachar({ tipo: "reiniciar" })} />;
  }
}
