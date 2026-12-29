"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/shell-v2/EnlaceConPais";
import { CampoTexto, idCampo } from "./CampoTexto";
import { CampoContrasena } from "./CampoContrasena";
import { IndicadorPasos } from "./IndicadorPasos";
import { ExpectativaAprobacion } from "./ExpectativaAprobacion";
import { SelectorZonas, type EstadoMunicipios, type Municipio } from "./SelectorZonas";
import {
  CATEGORIAS,
  DATOS_INICIALES,
  LIMITES,
  MENSAJE_FALLO_RED,
  TITULOS_PASO,
  alternarCategoria,
  aPayload,
  interpretarRespuesta,
  primerPasoInvalido,
  validarPaso,
  type DatosRegistro,
  type Errores,
  type PasoRegistro,
} from "./registro-formulario";

/**
 * Registro en 3 pasos. TODOS los datos viven aquí (un solo `useState`), nunca en los pasos: por eso
 * volver atrás no pierde nada. Cada paso solo pinta; la validación y la traducción de errores del
 * servidor están en `registro-formulario.ts` (probadas sin navegador).
 */
export function RegistroOrganizacion({ modoDemo }: { modoDemo: boolean }) {
  const [paso, setPaso] = useState<PasoRegistro>(1);
  const [datos, setDatos] = useState<DatosRegistro>(DATOS_INICIALES);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [estadoMunicipios, setEstadoMunicipios] = useState<EstadoMunicipios>("cargando");

  const encabezado = useRef<HTMLHeadingElement>(null);
  // Qué recibe el foco tras el próximo render: un campo por id, el título del paso, o nada.
  // Es un ref y no estado: pedir el foco no debe provocar otro render.
  const foco = useRef<{ campoId: string } | "titulo" | null>(null);

  const cargarMunicipios = useCallback((señal?: AbortSignal) => {
    fetch("/api/municipios", { signal: señal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((j) => {
        setMunicipios(j.data ?? []);
        setEstadoMunicipios("listo");
      })
      .catch((e) => {
        if (e?.name !== "AbortError") setEstadoMunicipios("error");
      });
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    cargarMunicipios(ctrl.signal);
    return () => ctrl.abort();
  }, [cargarMunicipios]);

  // Tras cambiar de paso o fallar la validación, el foco se mueve a donde la persona debe mirar:
  // al primer campo con error, o al título del paso. Sin esto, con lector de pantalla o teclado el
  // foco queda en un botón que ya no existe.
  useEffect(() => {
    const pedido = foco.current;
    if (!pedido) return;
    foco.current = null;
    if (pedido === "titulo") encabezado.current?.focus();
    else document.getElementById(pedido.campoId)?.focus();
  });

  function cambiar<K extends keyof DatosRegistro>(campo: K, valor: DatosRegistro[K]) {
    setDatos((d) => ({ ...d, [campo]: valor }));
    // El error de un campo se limpia al editarlo; no se re-valida a cada tecla (sería ruido).
    setErrores((e) => (e[campo] ? { ...e, [campo]: undefined } : e));
  }

  function irAPaso(destino: PasoRegistro, campoConError?: string) {
    setPaso(destino);
    foco.current = campoConError ? { campoId: campoConError } : "titulo";
  }

  function primerCampoConError(e: Errores): string | undefined {
    const orden: (keyof DatosRegistro)[] = ["nombre", "contactoNombre", "email", "password", "descripcion", "categorias", "zonas", "acuerdo"];
    const k = orden.find((c) => e[c]);
    return k ? idCampo(k) : undefined;
  }

  function avanzar() {
    const e = validarPaso(paso, datos);
    setErrores(e);
    setErrorGeneral(null);
    if (Object.keys(e).length > 0) {
      const campoId = primerCampoConError(e);
      if (campoId) foco.current = { campoId };
      return;
    }
    irAPaso((paso + 1) as PasoRegistro);
  }

  async function enviar() {
    setErrorGeneral(null);
    const invalido = primerPasoInvalido(datos);
    if (invalido) {
      setErrores(invalido.errores);
      irAPaso(invalido.paso, primerCampoConError(invalido.errores));
      return;
    }

    setEnviando(true);
    try {
      const resp = await fetch("/api/organizaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(aPayload(datos)),
      });
      const cuerpo: unknown = await resp.json().catch(() => null);
      const r = interpretarRespuesta(resp.status, cuerpo);
      if (r.tipo === "ok") {
        // La contraseña no debe seguir viva en memoria de la página una vez creada la cuenta.
        setDatos((d) => ({ ...d, password: "" }));
        setEnviado(true);
        return;
      }
      if (r.tipo === "campos") {
        setErrores(r.errores);
        setErrorGeneral(r.mensaje);
        irAPaso(r.paso, primerCampoConError(r.errores));
        return;
      }
      setErrorGeneral(r.mensaje);
    } catch {
      setErrorGeneral(MENSAJE_FALLO_RED);
    } finally {
      setEnviando(false);
    }
  }

  function alEnviarFormulario(ev: React.FormEvent) {
    ev.preventDefault();
    if (enviando) return;
    if (paso < 3) avanzar();
    // En demo el servidor rechaza el registro (403): no se intenta, para no hacer que la persona
    // llene 3 pasos y descubra el rechazo al final. El botón también está desactivado.
    else if (!modoDemo) void enviar();
  }

  if (enviado) {
    return (
      <div className="space-y-4">
        <div role="status" className="rounded-tarjeta border border-emerald-700 bg-emerald-50 p-5 text-emerald-950">
          <h1 ref={(el) => el?.focus()} tabIndex={-1} className="text-2xl font-bold outline-none">
            Recibimos tu registro
          </h1>
          <p className="mt-2 text-sm">
            <strong>{datos.nombre.trim()}</strong> quedó registrada y <strong>pendiente de aprobación</strong>.
            Todavía no puedes operar.
          </p>
        </div>
        <ExpectativaAprobacion titulo="Qué sigue" />
        <div className="flex flex-wrap gap-2">
          <Link href="/ingresar" className="inline-flex min-h-12 items-center rounded-control bg-gray-900 px-5 font-semibold text-white">
            Ir a ingresar
          </Link>
          <Link href="/ayudar" className="inline-flex min-h-12 items-center rounded-control border border-gray-400 px-5 font-semibold">
            Volver a Cómo ayudar
          </Link>
        </div>
      </div>
    );
  }

  const hayErrores = Object.values(errores).some(Boolean);

  return (
    <form onSubmit={alEnviarFormulario} noValidate aria-busy={enviando} className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Registrar mi organización</h1>
        <p className="mt-1 text-sm text-gray-600">
          Tu registro queda pendiente de aprobación por un coordinador antes de operar. Son 3 pasos
          cortos y puedes volver atrás sin perder lo escrito.
        </p>
        {modoDemo && (
          <p className="mt-2 rounded-control bg-amber-50 p-3 text-sm text-amber-900">
            Proyecto completo, sin datos reales: puedes recorrer los 3 pasos con datos ficticios, pero
            el registro <strong>no se envía</strong> ni se guarda ningún dato de organizaciones reales.
          </p>
        )}
      </div>

      <IndicadorPasos actual={paso} />

      <h2 ref={encabezado} tabIndex={-1} className="text-lg font-bold outline-none">
        {TITULOS_PASO[paso]}
      </h2>

      {(errorGeneral || hayErrores) && (
        <p role="alert" className="rounded-control bg-red-50 p-3 text-sm font-medium text-red-800">
          {errorGeneral ?? "Revisa los campos marcados."}
        </p>
      )}

      {paso === 1 && (
        <div className="space-y-4">
          <CampoTexto nombre="nombre" etiqueta="Nombre de la organización" valor={datos.nombre} alCambiar={(v) => cambiar("nombre", v)} error={errores.nombre} autoComplete="organization" maxLength={160} />
          <CampoTexto nombre="contactoNombre" etiqueta="Nombre de la persona de contacto" valor={datos.contactoNombre} alCambiar={(v) => cambiar("contactoNombre", v)} error={errores.contactoNombre} autoComplete="name" maxLength={120} />
          <CampoTexto nombre="email" etiqueta="Correo (con él ingresarás)" type="email" valor={datos.email} alCambiar={(v) => cambiar("email", v)} error={errores.email} autoComplete="email" />
          <CampoContrasena valor={datos.password} alCambiar={(v) => cambiar("password", v)} error={errores.password} minimo={LIMITES.passwordMin} />
          <CampoTexto nombre="descripcion" etiqueta="¿Qué puede aportar tu organización?" ayuda="Una o dos frases: qué hacen, con qué recursos y dónde." valor={datos.descripcion} alCambiar={(v) => cambiar("descripcion", v)} error={errores.descripcion} multilinea filas={4} maxLength={LIMITES.descripcionMax} />
        </div>
      )}

      {paso === 2 && (
        <div className="space-y-5">
          <fieldset aria-describedby={errores.categorias ? "registro-categorias-error" : undefined}>
            <legend className="text-sm font-medium">Categorías de ayuda que ofrecen</legend>
            <div className="mt-2 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {CATEGORIAS.map((c, i) => (
                <label key={c.valor} className="flex min-h-12 items-center gap-3 rounded-control border border-gray-300 px-3 text-sm">
                  <input
                    id={i === 0 ? idCampo("categorias") : undefined}
                    type="checkbox"
                    className="size-5"
                    checked={datos.categorias.includes(c.valor)}
                    onChange={() => cambiar("categorias", alternarCategoria(datos.categorias, c.valor))}
                  />
                  {c.etiqueta}
                </label>
              ))}
            </div>
            {errores.categorias && (
              <p id="registro-categorias-error" className="mt-1 text-sm font-medium text-red-700">
                {errores.categorias}
              </p>
            )}
          </fieldset>

          <SelectorZonas
            municipios={municipios}
            estado={estadoMunicipios}
            zonas={datos.zonas}
            alCambiar={(z) => cambiar("zonas", z)}
            alReintentar={() => {
              setEstadoMunicipios("cargando");
              cargarMunicipios();
            }}
          />
        </div>
      )}

      {paso === 3 && (
        <div className="space-y-4">
          <dl className="rounded-tarjeta border border-gray-300 p-4 text-sm">
            <ResumenFila titulo="Organización" valor={`${datos.nombre.trim()} · ${datos.email.trim()}`} />
            <ResumenFila
              titulo="Ayuda que ofrece"
              valor={datos.categorias.map((v) => CATEGORIAS.find((c) => c.valor === v)?.etiqueta ?? v).join(", ")}
            />
            <ResumenFila
              titulo="Cobertura"
              valor={datos.zonas.length === 0 ? "Todo el país" : `${datos.zonas.length} municipio(s)`}
            />
          </dl>

          <div className="rounded-tarjeta border border-gray-300 p-4 text-sm text-gray-800">
            <h3 className="font-bold">Acuerdo de tratamiento de datos</h3>
            <p className="mt-1">
              Usaremos los datos de tu organización solo para evaluar tu registro y coordinar la ayuda
              (Ley 1581 de 2012). Podrás pedir su corrección o eliminación.
            </p>
            <label className="mt-3 flex min-h-12 items-start gap-3">
              <input
                id={idCampo("acuerdo")}
                type="checkbox"
                className="mt-0.5 size-5 shrink-0"
                checked={datos.acuerdo}
                onChange={(e) => cambiar("acuerdo", e.target.checked)}
                aria-invalid={errores.acuerdo ? true : undefined}
                aria-describedby={errores.acuerdo ? "registro-acuerdo-error" : undefined}
              />
              <span>Autorizo el tratamiento de los datos de mi organización para coordinar ayuda.</span>
            </label>
            {errores.acuerdo && (
              <p id="registro-acuerdo-error" className="mt-1 font-medium text-red-700">
                {errores.acuerdo}
              </p>
            )}
          </div>

          <ExpectativaAprobacion />

          {modoDemo && (
            <p role="status" className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
              Fin del recorrido con datos ficticios: aquí el registro real se enviaría para aprobación.
              En esta versión no se envía nada.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        {paso > 1 ? (
          <button
            type="button"
            onClick={() => {
              setErrores({});
              setErrorGeneral(null);
              irAPaso((paso - 1) as PasoRegistro);
            }}
            disabled={enviando}
            className="min-h-12 rounded-control border border-gray-400 px-5 font-semibold disabled:opacity-60"
          >
            Atrás
          </button>
        ) : (
          <Link href="/ayudar" className="inline-flex min-h-12 items-center justify-center rounded-control border border-gray-400 px-5 font-semibold">
            Cancelar
          </Link>
        )}
        <button
          type="submit"
          disabled={enviando || (modoDemo && paso === 3)}
          className="min-h-12 rounded-control bg-gray-900 px-6 font-semibold text-white disabled:opacity-60"
        >
          {paso < 3
            ? "Continuar"
            : modoDemo
              ? "Registro no disponible sin datos reales"
              : enviando
                ? "Registrando…"
                : "Registrar organización"}
        </button>
      </div>
    </form>
  );
}

function ResumenFila({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-1 sm:flex-row sm:gap-3">
      <dt className="shrink-0 font-medium text-gray-600 sm:w-36">{titulo}</dt>
      <dd className="min-w-0 break-words">{valor}</dd>
    </div>
  );
}
