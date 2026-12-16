"use client";

import { useState } from "react";
import { Boton, Campo } from "@/components/ui";
import { CHIPS_HERIDOS, CHIPS_PERSONAS } from "@/content/atrapado/chips";
import type { RespuestaHeridos } from "@/content/atrapado/plantillas-sms";
import { AvisarConfianza } from "./AvisarConfianza";
import { GrupoDeChips } from "./GrupoDeChips";
import { armarGuionRemoto, DATOS_REMOTO_VACIOS, type DatosRemoto } from "./guion-remoto";
import { personasParaSms } from "./flujo";
import {
  AYUDA_REUNIR,
  conNumero,
  DATOS_A_REUNIR,
  ETIQUETA_HERIDOS,
  ETIQUETA_MUNICIPIO,
  ETIQUETA_PERSONAS,
  ETIQUETA_REFERENCIA,
  ETIQUETA_TELEFONO_MIO,
  ETIQUETA_TELEFONO_PERSONA,
  ETIQUETA_ULTIMO_CONTACTO,
  TEXTO_DEJA_TELEFONO_LIBRE,
  TEXTO_NO_IR,
  TEXTO_PREGUNTA_FINAL,
  TEXTO_QUE_DECIR_AYUDA,
  TEXTO_REMOTO_COMPARTIR,
  TEXTO_REMOTO_LLAMADA,
  TITULO_NO_IR,
  TITULO_QUE_DECIR,
  TITULO_REMOTO,
  TITULO_REMOTO_COMPARTIR,
  TITULO_REUNIR,
} from "./textos";

/**
 * Modo para quien NO está en el lugar (familiar, amigo, testigo a distancia). Corrección
 * obligatoria del juez 14 (d.2): quien reporta casi siempre está lejos. No hay B0 aquí porque
 * no hay peligro físico propio que evaluar; en su lugar el mensaje central es NO ir a la zona.
 * Todo vive en memoria de esta pantalla: nada se guarda ni se envía.
 */
export function ModoRemoto({ numero, alVolver }: { numero: string; alVolver: () => void }) {
  const [d, setD] = useState<DatosRemoto>(DATOS_REMOTO_VACIOS);
  const cambiar = <K extends keyof DatosRemoto>(k: K, v: DatosRemoto[K]) => setD((a) => ({ ...a, [k]: v }));
  const guion = armarGuionRemoto(d);

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">{TITULO_REMOTO}</h2>
      <p className="text-base">{TEXTO_REMOTO_LLAMADA}</p>

      <section aria-labelledby="remoto-no-ir" className="space-y-2">
        <h3 id="remoto-no-ir" className="text-xl font-bold">
          {TITULO_NO_IR}
        </h3>
        <p className="text-lg">{conNumero(TEXTO_NO_IR, numero)}</p>
      </section>

      <section aria-labelledby="remoto-reunir" className="space-y-4">
        <h3 id="remoto-reunir" className="text-xl font-bold">
          {TITULO_REUNIR}
        </h3>
        <p className="text-base">{AYUDA_REUNIR}</p>
        <ul className="list-disc space-y-1 pl-6 text-base">
          {DATOS_A_REUNIR.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <Campo nombre="remoto-referencia" etiqueta={ETIQUETA_REFERENCIA} value={d.referencia} maxLength={120} onChange={(e) => cambiar("referencia", e.target.value)} />
        <Campo nombre="remoto-municipio" etiqueta={ETIQUETA_MUNICIPIO} value={d.municipio} maxLength={60} onChange={(e) => cambiar("municipio", e.target.value)} />
        <GrupoDeChips
          leyenda={ETIQUETA_PERSONAS}
          opciones={CHIPS_PERSONAS}
          elegidos={d.personas ? [d.personas] : []}
          alCambiar={(ids) => cambiar("personas", ids[0])}
        />
        <GrupoDeChips
          leyenda={ETIQUETA_HERIDOS}
          opciones={CHIPS_HERIDOS}
          elegidos={d.heridos ? [d.heridos] : []}
          alCambiar={(ids) => cambiar("heridos", ids[0] as RespuestaHeridos | undefined)}
        />
        <Campo nombre="remoto-contacto" etiqueta={ETIQUETA_ULTIMO_CONTACTO} value={d.ultimoContacto} maxLength={80} onChange={(e) => cambiar("ultimoContacto", e.target.value)} />
        <Campo nombre="remoto-tel-persona" etiqueta={ETIQUETA_TELEFONO_PERSONA} type="tel" inputMode="tel" autoComplete="off" value={d.telefonoPersona} maxLength={20} onChange={(e) => cambiar("telefonoPersona", e.target.value)} />
        <Campo nombre="remoto-tel-mio" etiqueta={ETIQUETA_TELEFONO_MIO} type="tel" inputMode="tel" autoComplete="off" value={d.telefonoMio} maxLength={20} onChange={(e) => cambiar("telefonoMio", e.target.value)} />
      </section>

      <section aria-labelledby="remoto-decir" className="space-y-3">
        <h3 id="remoto-decir" className="text-xl font-bold">
          {TITULO_QUE_DECIR}
        </h3>
        <p className="text-base">{TEXTO_QUE_DECIR_AYUDA}</p>
        <ol className="list-decimal space-y-2 pl-6 text-lg">
          {guion.map((linea) => (
            <li key={linea}>{linea}</li>
          ))}
        </ol>
        <p className="text-base">{conNumero(TEXTO_PREGUNTA_FINAL, numero)}</p>
        <p className="text-base">{TEXTO_DEJA_TELEFONO_LIBRE}</p>
      </section>

      <section aria-labelledby="remoto-compartir" className="space-y-3">
        <h3 id="remoto-compartir" className="text-xl font-bold">
          {TITULO_REMOTO_COMPARTIR}
        </h3>
        <p className="text-base">{TEXTO_REMOTO_COMPARTIR}</p>
        <AvisarConfianza
          conUbicacion={false}
          datos={{
            referencia: d.referencia,
            municipio: d.municipio,
            personas: personasParaSms(d.personas),
            heridos: d.heridos,
            telefono: d.telefonoMio,
            numeroEmergencia: numero,
          }}
        />
      </section>

      <Boton type="button" variante="fantasma" onClick={alVolver}>
        Volver al inicio
      </Boton>
    </div>
  );
}
