"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Aviso, Boton, clasesBoton } from "@/components/ui";
import { ATRIBUTO_EN_PAGINA } from "@/components/sos/AvisoSinConexion";
import { enlaceSms } from "@/components/sos/compartir";
import { MOTIVO_SIN_UBICACION } from "@/components/sos/textos";
import { CHIPS_HERIDOS, CHIPS_PELIGROS, CHIPS_PERSONAS } from "@/content/atrapado/chips";
import { AVISO_ABRIR_MENSAJES, ESTADOS_SMS } from "@/content/atrapado/plantillas-sms";
import { codificarPlusCode } from "@/lib/pluscode";
import { codificarFragmento, type DatosDictado } from "./datos-compartidos";
import { componerMensajeAtrapado, horaDeLectura } from "./mensaje-atrapado";
import { rutaConPais } from "./rutas";
import {
  AYUDA_MENSAJE,
  AYUDA_PELIGROS,
  AYUDA_REFERENCIA,
  BOTON_ABRIR_MENSAJES,
  BOTON_BUSCAR_UBICACION,
  BOTON_COMPARTIR,
  BOTON_COPIAR,
  BOTON_DICTAR,
  ETIQUETA_ESTADO_MENSAJE,
  ETIQUETA_HERIDOS,
  ETIQUETA_PELIGROS,
  ETIQUETA_PERSONAS,
  ETIQUETA_REFERENCIA,
  ETIQUETA_TELEFONO,
  RUTAS_ATRAPADO,
  TEXTO_APROXIMADA,
  TEXTO_BUSCANDO,
  TEXTO_CODIGO_DICTAR,
  TEXTO_COPIADO,
  TEXTO_NO_SE_PUDO_COMPARTIR,
  TEXTO_NO_SE_PUDO_COPIAR,
  TEXTO_PERMISO_UBICACION,
  TEXTO_SIN_UBICACION_IGUAL_AVISA,
  TITULO_CODIGO,
  TITULO_DATOS_OPCIONALES,
  TITULO_MENSAJE,
} from "./textos";
import { useUbicacionConReferencia, type UbicacionConReferencia } from "./useLecturaUbicacion";

const sinSuscripcion = () => () => {};
const puedeCompartir = () => typeof navigator !== "undefined" && typeof navigator.share === "function";
const CLASE_CAMPO = "min-h-[48px] w-full rounded-[12px] border-2 px-3 text-base bg-transparent";
const CLASE_OPCION = "inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[12px] border-2 px-4 text-base";

/** Una pregunta de una sola respuesta, como botones de opción grandes. */
function GrupoUnico({ nombre, leyenda, opciones, valor, alCambiar }: {
  nombre: string;
  leyenda: string;
  opciones: readonly { id: string; etiqueta: string }[];
  valor: string;
  alCambiar: (v: string) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-base font-semibold">{leyenda}</legend>
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => (
          <label key={o.id} className={CLASE_OPCION}>
            <input type="radio" name={nombre} checked={valor === o.id} onChange={() => alCambiar(o.id)} />
            {o.etiqueta}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * A2: ubicación + mensaje de texto. Nada sale de aquí salvo por un gesto de la persona (abrir su
 * app de mensajes, copiar o compartir). El estado del mensaje solo puede ser "Sin enviar" o "Abre
 * tu mensaje": Puente no puede saber si el mensaje salió (09 §11 #15).
 */
export function EnviarUbicacion({
  pais,
  onDatos,
  onDictar,
  compartida,
}: {
  pais: string;
  /** Lectura y "dónde estás" de la página que lo contiene; sin ella usa los suyos. */
  compartida?: UbicacionConReferencia;
  /** Recibe lo escrito y la ubicación leída (mismo formato que el enlace de "letra grande"). */
  onDatos?: (fragmento: string) => void;
  /** Si viene, "letra grande" se abre aquí mismo, sin pedir otra página (puede no haber señal). */
  onDictar?: () => void;
}) {
  const propia = useUbicacionConReferencia();
  const { estado, solicitar, referencia, setReferencia } = compartida ?? propia;
  const hojaDisponible = useSyncExternalStore(sinSuscripcion, puedeCompartir, () => false);
  const [telefono, setTelefono] = useState("");
  const [personas, setPersonas] = useState("");
  const [heridos, setHeridos] = useState("");
  const [peligros, setPeligros] = useState<string[]>([]);
  const [estadoMensaje, setEstadoMensaje] = useState<(typeof ESTADOS_SMS)[number]>("Sin enviar");
  const [aviso, setAviso] = useState<string | null>(null);

  const lectura = estado.fase === "lista" && estado.resultado.ok ? { r: estado.resultado, leidoEn: estado.leidoEn } : null;
  const plusCode = lectura ? codificarPlusCode(lectura.r.coordenadas.latitud, lectura.r.coordenadas.longitud) : undefined;
  const hora = lectura ? horaDeLectura(lectura.leidoEn) : undefined;

  const mensaje = componerMensajeAtrapado({
    plusCode,
    radioM: lectura?.r.radioM,
    referencia: referencia.trim() || undefined,
    personas: personas || undefined,
    heridos: heridos || undefined,
    telefono: telefono || undefined,
    hora,
  });

  const datosDictado: DatosDictado = {
    plusCode,
    radioM: lectura?.r.radioM,
    leidoEn: lectura?.leidoEn,
    referencia: referencia.trim() || undefined,
    personas: personas || undefined,
    heridos: heridos || undefined,
    peligros,
    telefono: telefono || undefined,
  };
  const fragmento = codificarFragmento(datosDictado);
  const enlaceDictar = rutaConPais(RUTAS_ATRAPADO.dictar, pais, fragmento);
  useEffect(() => onDatos?.(fragmento), [fragmento, onDatos]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje);
      setAviso(TEXTO_COPIADO);
    } catch {
      setAviso(TEXTO_NO_SE_PUDO_COPIAR);
    }
  }

  async function compartir() {
    try {
      await navigator.share({ text: mensaje });
    } catch (e) {
      // Cerrar la hoja sin elegir lanza AbortError: no es un fallo.
      if (!(e instanceof DOMException && e.name === "AbortError")) setAviso(TEXTO_NO_SE_PUDO_COMPARTIR);
    }
  }

  const alternarPeligro = (id: string) =>
    setPeligros((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="space-y-6">
      <section aria-labelledby="titulo-ubicacion" className="space-y-3">
        <h2 id="titulo-ubicacion" className="sr-only">
          {TITULO_CODIGO}
        </h2>
        {estado.fase === "inactiva" && (
          <>
            <p className="text-base">{TEXTO_PERMISO_UBICACION}</p>
            <Boton variante="secundario" tamano="grande" anchoCompleto icono="ubicacion" onClick={solicitar}>
              {BOTON_BUSCAR_UBICACION}
            </Boton>
          </>
        )}
        {estado.fase === "buscando" && (
          <p role="status" className="text-base">
            {TEXTO_BUSCANDO}
          </p>
        )}
        {estado.fase === "lista" && !estado.resultado.ok && (
          <Aviso variante="aviso">
            <p>{MOTIVO_SIN_UBICACION[estado.resultado.motivo]}</p>
            <p>{TEXTO_SIN_UBICACION_IGUAL_AVISA}</p>
          </Aviso>
        )}
        {/* La lectura se comparte con "letra grande": si falló allí, aquí se puede reintentar. */}
        {estado.fase === "lista" && !estado.resultado.ok && (
          <Boton variante="secundario" tamano="grande" anchoCompleto icono="ubicacion" onClick={solicitar}>
            {BOTON_BUSCAR_UBICACION}
          </Boton>
        )}
        {lectura && plusCode && (
          <div role="status" className="space-y-1 rounded-[16px] border-2 p-4">
            <p className="text-base font-semibold">{TITULO_CODIGO}</p>
            <p translate="no" className="font-mono text-3xl font-bold tracking-widest">
              {plusCode}
            </p>
            <p className="text-base">
              {TEXTO_CODIGO_DICTAR} Precisión {lectura.r.nivel === "precisa" ? "buena" : "aproximada"}: unos {lectura.r.radioM}{" "}
              metros. Lectura de las {hora}.
              {lectura.r.nivel === "aproximada" && ` ${TEXTO_APROXIMADA}`}
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="titulo-datos" className="space-y-4">
        <h2 id="titulo-datos" className="text-xl font-bold">
          {TITULO_DATOS_OPCIONALES}
        </h2>
        <div className="space-y-1">
          <label htmlFor="referencia" className="text-base font-semibold">
            {ETIQUETA_REFERENCIA}
          </label>
          <p id="ayuda-referencia" className="text-base">
            {AYUDA_REFERENCIA}
          </p>
          <input
            id="referencia"
            className={CLASE_CAMPO}
            value={referencia}
            maxLength={60}
            aria-describedby="ayuda-referencia"
            onChange={(e) => setReferencia(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="telefono" className="text-base font-semibold">
            {ETIQUETA_TELEFONO}
          </label>
          <input
            id="telefono"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className={CLASE_CAMPO}
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
          />
        </div>
        <GrupoUnico nombre="personas" leyenda={ETIQUETA_PERSONAS} opciones={CHIPS_PERSONAS} valor={personas} alCambiar={setPersonas} />
        <GrupoUnico nombre="heridos" leyenda={ETIQUETA_HERIDOS} opciones={CHIPS_HERIDOS} valor={heridos} alCambiar={setHeridos} />
        <fieldset className="space-y-2">
          <legend className="text-base font-semibold">{ETIQUETA_PELIGROS}</legend>
          <p className="text-base">{AYUDA_PELIGROS}</p>
          <div className="flex flex-wrap gap-2">
            {CHIPS_PELIGROS.map((p) => (
              <label key={p.id} className={CLASE_OPCION}>
                <input type="checkbox" checked={peligros.includes(p.id)} onChange={() => alternarPeligro(p.id)} />
                {p.etiqueta}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section aria-labelledby="titulo-mensaje" className="space-y-3">
        <h2 id="titulo-mensaje" className="text-xl font-bold">
          {TITULO_MENSAJE}
        </h2>
        <p className="text-base">{AYUDA_MENSAJE}</p>
        <p translate="no" className="rounded-[16px] border-2 p-4 font-mono text-base break-words">
          {mensaje}
        </p>
        <p className="text-base">{AVISO_ABRIR_MENSAJES}</p>
        <a
          href={enlaceSms(mensaje)}
          className={clasesBoton("primario", "grande", true)}
          onClick={() => setEstadoMensaje("Abre tu mensaje")}
        >
          {BOTON_ABRIR_MENSAJES}
        </a>
        <Boton variante="secundario" tamano="grande" anchoCompleto icono="mensaje" onClick={copiar}>
          {BOTON_COPIAR}
        </Boton>
        {hojaDisponible && (
          <Boton variante="secundario" tamano="grande" anchoCompleto icono="mensaje" onClick={compartir}>
            {BOTON_COMPARTIR}
          </Boton>
        )}
        <a
          href={enlaceDictar}
          className={clasesBoton("secundario", "grande", true)}
          {...(onDictar && { [ATRIBUTO_EN_PAGINA]: true })}
          onClick={
            onDictar &&
            ((e) => {
              e.preventDefault();
              onDictar();
            })
          }
        >
          {BOTON_DICTAR}
        </a>
        <p role="status" className="text-base">
          <span className="font-semibold">{ETIQUETA_ESTADO_MENSAJE}:</span> {estadoMensaje}
        </p>
        {aviso && (
          <p role="status" className="text-base">
            {aviso}
          </p>
        )}
      </section>
    </div>
  );
}
