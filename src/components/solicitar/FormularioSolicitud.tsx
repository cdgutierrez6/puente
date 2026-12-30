"use client";

import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CASILLA_DATOS_FICTICIOS, NADIE_RESPONDE, ROTULO_PROYECTO } from "@/content/aviso-proyecto";
import { CLAVE_SEGUIMIENTO, CLAVE_ULTIMO_CASO } from "@/lib/almacen-seguimiento";
import { ConfirmacionDemo } from "../solicitar-v2/ConfirmacionDemo";
import { esDeOtroDepartamento } from "./municipios";
import { ComboboxMunicipio } from "./ComboboxMunicipio";
import { Confirmacion, type ResultadoSolicitud } from "./Confirmacion";
import { MensajeCampo } from "./MensajeCampo";
import {
  almacenDelNavegador,
  borrarBorrador,
  cargarBorrador,
  guardarBorrador,
  type ViaBorrador,
} from "./borrador";
import { ATAJOS, MAX_TEXTO } from "./constantes";
import { CLASE_ETIQUETA, claseCampo } from "./estilos";
import type { MunicipioElegido } from "./municipios";
import { agregarAtajo } from "./texto";
import { useMunicipios } from "./useMunicipios";
import {
  errorDeRed,
  interpretarError,
  primerCampoConError,
  sinErrorDe,
  validarFormulario,
  type CampoForm,
  type ErrorEnvio,
  type ErroresCampo,
} from "./validacion";

const ESPERA_GUARDADO_MS = 400;

/** useSyncExternalStore exige subscribe aunque no haya nada que escuchar: "hidratado" no cambia después. */
const suscribirNada = () => () => {};

/**
 * Formulario de solicitud de ayuda — mobile-first, liviano y accesible.
 * Pensado para baja conectividad: sin dependencias pesadas, un solo POST, y lo escrito se
 * conserva en el dispositivo (borrador) hasta que el envío tenga éxito.
 *
 * `modoDemo` lo decide el SERVIDOR (PUENTE_MODO) y llega como prop: en demo se ocultan nombre,
 * teléfono y ubicación exacta porque la API los rechaza (422) y no deben pedirse.
 *
 * `sinGuardar` (aditivo; por defecto false, así la v1 no cambia) lo activa la página con
 * PUENTE_UI=v2 en demo: el formulario NO hace POST ni lee/escribe el borrador del navegador. En la
 * v1 en demo solo se bloquea el POST (el borrador local se conserva, como siempre). Al
 * enviar muestra la pantalla de demostración. Es la misma garantía del asistente (invariante 1);
 * sin ella, "Escribir en vez de elegir" sería una puerta lateral que sí crea un caso de ejemplo.
 * Lo fija el test `sin-guardar.test.ts`.
 */
export function FormularioSolicitud({
  modoDemo,
  sinGuardar: sinGuardarPedido = false,
  enviaEjemplo = false,
  lugar,
  antesDelTitulo,
}: {
  modoDemo: boolean;
  sinGuardar?: boolean;
  /** Sin datos reales, pero el servidor SÍ recibe solicitudes ficticias (lo decide `recibeSolicitudesDeEjemplo`). */
  enviaEjemplo?: boolean;
  /**
   * Solo v2 (sin él, la v1 no cambia): añade país y departamento, y deja el botón de envío al final en
   * vez de fijo (fijo quedaba bajo la barra inferior). Con `fueraDeColombia` el formulario se oculta
   * (lo escrito se conserva) y no se puede enviar.
   */
  lugar?: { selectorPais: React.ReactNode; fueraDeColombia: React.ReactNode };
  /** Enlaces propios de quien lo envuelve: van en el cuerpo de la página (también en las confirmaciones). */
  antesDelTitulo?: React.ReactNode;
}) {
  // Dos garantías distintas, a propósito:
  //  - `bloqueaEnvio`: sin datos reales y con el envío de ejemplo apagado no se crea nada en el
  //    servidor (también lo rechaza con 403; esto evita ni intentarlo).
  //  - `sinBorrador`: no tocar el borrador del navegador. Solo lo pide la v2 (`sinGuardar`). En
  //    la v1 el borrador se conserva también en demo: vive solo en el dispositivo de quien
  //    escribe, no es una escritura en Puente, y quitarlo sería perder algo que ya funcionaba.
  const bloqueaEnvio = (sinGuardarPedido || modoDemo) && !enviaEjemplo;
  const sinBorrador = sinGuardarPedido;
  const [soloDemostracion, setSoloDemostracion] = useState(false);
  const { municipios, estado: estadoMunicipios, reintentar: reintentarMunicipios } = useMunicipios(lugar ? "geo" : "api");
  const [texto, setTexto] = useState("");
  const [municipioTexto, setMunicipioTexto] = useState("");
  const [municipio, setMunicipio] = useState<MunicipioElegido | null>(null);
  const [via, setVia] = useState<ViaBorrador>("AUTO_REPORTE");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [consentimiento, setConsentimiento] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [avisoUbicacion, setAvisoUbicacion] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoSolicitud | null>(null);
  const [errores, setErrores] = useState<ErroresCampo>({});
  const [errorEnvio, setErrorEnvio] = useState<ErrorEnvio | null>(null);
  const [borradorRestaurado, setBorradorRestaurado] = useState(false);
  const [listoParaGuardar, setListoParaGuardar] = useState(false);
  const [departamento, setDepartamento] = useState("");

  // Clave de idempotencia estable por formulario: un reintento tras un fallo de red NO crea
  // un segundo caso (se genera una sola vez, se reusa hasta que un envío tenga éxito).
  const idemKeyRef = useRef<string | null>(null);
  const textoRef = useRef<HTMLTextAreaElement>(null);

  // Restaurar el borrador DESPUÉS de hidratar: leerlo en el estado inicial haría que servidor y
  // cliente pintaran cosas distintas (hydration mismatch). `hidratado` es false en el servidor y
  // en el render de hidratación, y true después; la restauración corre UNA vez (ajuste de estado
  // durante el render, patrón que React documenta, en vez de un setState dentro de un efecto).
  // Hasta que corre no se guarda nada, para que el formulario vacío no pise el borrador sin leer.
  const hidratado = useSyncExternalStore(suscribirNada, () => true, () => false);
  if (hidratado && !listoParaGuardar) {
    setListoParaGuardar(true);
    const b = sinBorrador ? null : cargarBorrador(almacenDelNavegador());
    if (b) {
      setTexto(b.texto);
      setVia(b.via);
      if (b.municipio) {
        setMunicipioTexto(b.municipio.etiqueta);
        setMunicipio(b.municipio);
      }
      setBorradorRestaurado(true);
    }
  }

  useEffect(() => {
    if (sinBorrador || !listoParaGuardar || resultado) return;
    const t = setTimeout(() => {
      guardarBorrador(almacenDelNavegador(), {
        texto,
        via,
        municipio: municipio ? { codDane: municipio.codDane, etiqueta: municipioTexto } : null,
      });
    }, ESPERA_GUARDADO_MS);
    return () => clearTimeout(t);
  }, [texto, via, municipio, municipioTexto, listoParaGuardar, resultado, sinBorrador]);

  /** Al editar un campo se retira SU error (ver sinErrorDe); los demás siguen visibles. */
  const corregido = useCallback(
    (campo: CampoForm) => setErrores((previos) => sinErrorDe(previos, campo)),
    [],
  );

  function descartarBorrador() {
    borrarBorrador(almacenDelNavegador());
    setTexto("");
    setMunicipioTexto("");
    setMunicipio(null);
    setBorradorRestaurado(false);
    textoRef.current?.focus();
  }

  function capturarUbicacion() {
    setAvisoUbicacion(null);
    if (!navigator.geolocation) {
      setAvisoUbicacion("Tu dispositivo no permite ubicación automática. Descríbela en el mensaje.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        corregido("ubicacion");
      },
      () => setAvisoUbicacion("No se pudo obtener tu ubicación. Puedes describirla en el mensaje."),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  const enfocarCampo = useCallback((campo: string) => {
    // El id del control coincide con el nombre del campo; se espera al repintado para que aria-invalid ya esté puesto.
    requestAnimationFrame(() => document.getElementById(campo)?.focus());
  }, []);

  async function enviar(e?: React.FormEvent) {
    e?.preventDefault();
    if (enviando) return;
    setErrorEnvio(null);

    const encontrados = validarFormulario({
      texto,
      codMpio: municipio?.codDane ?? null,
      // Sin datos reales la casilla ("nadie va a responder") se exige también al reportar por otra persona.
      autoReporte: via === "AUTO_REPORTE" || modoDemo,
      consentimiento,
    });
    setErrores(encontrados);
    const primero = primerCampoConError(encontrados);
    if (primero) {
      enfocarCampo(primero);
      return;
    }

    if (bloqueaEnvio) {
      setSoloDemostracion(true);
      return;
    }

    setEnviando(true);
    if (!idemKeyRef.current) idemKeyRef.current = crypto.randomUUID();
    try {
      const resp = await fetch("/api/solicitudes", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idemKeyRef.current },
        body: JSON.stringify({
          texto,
          codMpio: municipio?.codDane,
          viaIntake: via,
          canal: "WEB",
          consentimiento,
          contacto:
            !modoDemo && (nombre || telefono)
              ? { nombre: nombre || undefined, telefono: telefono || undefined }
              : undefined,
          latExacta: modoDemo ? undefined : coords?.lat,
          lngExacta: modoDemo ? undefined : coords?.lng,
        }),
      });
      const cuerpo: unknown = await resp.json().catch(() => null);
      if (!resp.ok) {
        const fallo = interpretarError(resp.status, cuerpo);
        if (fallo.renovarClave) idemKeyRef.current = null;
        setErrores(fallo.campos);
        setErrorEnvio(fallo);
        const campo = primerCampoConError(fallo.campos);
        if (campo) enfocarCampo(campo);
        return;
      }
      const datos = (cuerpo as { data: ResultadoSolicitud }).data;
      guardarCredenciales(datos);
      borrarBorrador(almacenDelNavegador());
      setResultado(datos);
    } catch {
      // Lo escrito sigue en el estado (y en el borrador): solo hay que volver a intentar.
      setErrorEnvio(errorDeRed());
    } finally {
      setEnviando(false);
    }
  }

  if (soloDemostracion) return <ConfirmacionDemo antesDelTitulo={antesDelTitulo} onReiniciar={() => setSoloDemostracion(false)} />;
  if (resultado) return <Confirmacion antesDelTitulo={antesDelTitulo} resultado={resultado} modoDemo={modoDemo} />;

  const err = (campo: keyof ErroresCampo) => errores[campo];
  const descrito = (campo: keyof ErroresCampo, ...otros: string[]) =>
    [err(campo) ? `${campo}-error` : null, ...otros].filter(Boolean).join(" ") || undefined;

  const departamentos = lugar ? [...new Set(municipios.map((m) => m.depto))] : [];
  const municipiosVisibles = departamento ? municipios.filter((m) => m.depto === departamento) : municipios;

  function elegirDepartamento(nuevo: string) {
    setDepartamento(nuevo);
    if (municipio && nuevo && esDeOtroDepartamento(municipios, municipio.codDane, nuevo)) {
      setMunicipio(null);
      setMunicipioTexto("");
    }
  }

  return (
    <main id="contenido" className="mx-auto max-w-md px-5 py-8">
      {antesDelTitulo}
      <h1 className="text-2xl font-bold tracking-tight">Pedir ayuda</h1>
      <p className="mt-1 text-sm text-gray-700">
        {modoDemo ? NADIE_RESPONDE : "Cuéntanos qué necesitas. Es rápido y funciona con poca señal."}
      </p>

      {borradorRestaurado && (
        <div role="status" className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
          <span>Recuperamos lo que habías escrito.</span>
          <button type="button" onClick={descartarBorrador} className="min-h-11 rounded-lg px-3 font-semibold underline">
            Empezar de nuevo
          </button>
        </div>
      )}

      {lugar && <div className="mt-4">{lugar.selectorPais}</div>}
      {lugar?.fueraDeColombia && <div className="mt-4">{lugar.fueraDeColombia}</div>}

      <form hidden={Boolean(lugar?.fueraDeColombia)} onSubmit={enviar} className="mt-6 space-y-5" noValidate aria-busy={enviando}>
        <div>
          <label htmlFor="texto" className={CLASE_ETIQUETA}>
            ¿Qué necesitas? <span className="text-red-700">*</span>
          </label>
          <div role="group" aria-label="Atajos para empezar a escribir" className="mt-2 flex flex-wrap gap-2">
            {ATAJOS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setTexto((t) => agregarAtajo(t, a));
                  corregido("texto");
                  textoRef.current?.focus();
                }}
                className="min-h-11 rounded-full border border-gray-400 bg-white px-4 text-sm font-medium"
              >
                {a.etiqueta}
              </button>
            ))}
          </div>
          <textarea
            id="texto"
            ref={textoRef}
            required
            rows={5}
            maxLength={MAX_TEXTO}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              corregido("texto");
            }}
            aria-invalid={err("texto") ? true : undefined}
            aria-describedby={descrito("texto", "texto-contador")}
            placeholder="Ej: Somos 3 personas, hay un adulto mayor y no tenemos agua."
            className={claseCampo(Boolean(err("texto")))}
          />
          <p id="texto-contador" className="mt-1 text-right text-xs text-gray-700">
            {texto.length}/{MAX_TEXTO}
          </p>
          <MensajeCampo id="texto-error" mensaje={err("texto")} />
        </div>

        {lugar && (
          <div>
            <label htmlFor="departamento" className={CLASE_ETIQUETA}>
              Departamento <span className="text-gray-700">(opcional, acorta la lista de municipios)</span>
            </label>
            <select id="departamento" value={departamento} onChange={(e) => elegirDepartamento(e.target.value)} className={claseCampo(false)}>
              <option value="">Todos</option>
              {departamentos.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="municipio" className={CLASE_ETIQUETA}>
            Municipio <span className="text-red-700">*</span>
          </label>
          <ComboboxMunicipio
            id="municipio"
            municipios={municipiosVisibles}
            estado={estadoMunicipios}
            onReintentar={reintentarMunicipios}
            valor={municipioTexto}
            onValor={setMunicipioTexto}
            // Teclear NO corrige: el error pide ELEGIR de la lista, así que solo una elección lo retira.
            onElegir={(m) => {
              setMunicipio(m);
              if (m) corregido("municipio");
            }}
            seleccionado={municipio}
            invalido={Boolean(err("municipio"))}
            describedBy={descrito("municipio")}
          />
          <MensajeCampo id="municipio-error" mensaje={err("municipio")} />
        </div>

        <fieldset>
          <legend className="text-sm font-medium">¿Para quién es la ayuda?</legend>
          <div className="mt-1 space-y-1">
            <OpcionRadio checked={via === "AUTO_REPORTE"} onSelect={() => setVia("AUTO_REPORTE")}>
              Para mí / mi familia
            </OpcionRadio>
            <OpcionRadio checked={via === "TERCERO"} onSelect={() => setVia("TERCERO")}>
              Reporto por otra persona
            </OpcionRadio>
          </div>
        </fieldset>

        {modoDemo ? (
          <div role="note" className="rounded-lg border border-amber-500 bg-amber-50 p-3 text-sm text-amber-950">
            <p className="font-semibold">Si es una emergencia real, llama primero al <EnlaceEmergenciaDelLugar className="underline" />.</p>
            <p className="mt-1">{ROTULO_PROYECTO}. {NADIE_RESPONDE}</p>
            <p className="mt-1 font-semibold">Usa solo datos ficticios.</p>
            <p className="mt-1">
              No te pedimos nombre, teléfono, dirección ni ubicación. Tampoco los escribas en el
              mensaje: el texto de la solicitud no se guarda en Puente.
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="nombre" className={CLASE_ETIQUETA}>
                  Nombre <span className="text-gray-700">(opcional)</span>
                </label>
                <input
                  id="nombre"
                  autoComplete="name"
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    corregido("nombre");
                  }}
                  aria-invalid={err("nombre") ? true : undefined}
                  aria-describedby={descrito("nombre")}
                  className={claseCampo(Boolean(err("nombre")))}
                />
                <MensajeCampo id="nombre-error" mensaje={err("nombre")} />
              </div>
              <div>
                <label htmlFor="telefono" className={CLASE_ETIQUETA}>
                  Teléfono <span className="text-gray-700">(opcional)</span>
                </label>
                <input
                  id="telefono"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={telefono}
                  onChange={(e) => {
                    setTelefono(e.target.value);
                    corregido("telefono");
                  }}
                  aria-invalid={err("telefono") ? true : undefined}
                  aria-describedby={descrito("telefono")}
                  className={claseCampo(Boolean(err("telefono")))}
                />
                <MensajeCampo id="telefono-error" mensaje={err("telefono")} />
              </div>
            </div>

            <div>
              <button
                id="ubicacion"
                type="button"
                onClick={capturarUbicacion}
                aria-describedby={descrito("ubicacion", "ubicacion-aviso")}
                className="min-h-11 w-full rounded-lg border border-gray-400 bg-white p-3 text-sm font-medium"
              >
                {coords ? "📍 Ubicación capturada" : "📍 Usar mi ubicación (opcional)"}
              </button>
              <p id="ubicacion-aviso" role="status" className="mt-1 text-sm text-gray-800">
                {avisoUbicacion}
              </p>
              <MensajeCampo id="ubicacion-error" mensaje={err("ubicacion")} />
            </div>
          </>
        )}

        {(via === "AUTO_REPORTE" || modoDemo) && (
          <div>
            <label className="flex min-h-11 items-start gap-3 py-1 text-sm text-gray-800">
              <input
                id="consentimiento"
                type="checkbox"
                checked={consentimiento}
                onChange={(e) => {
                  setConsentimiento(e.target.checked);
                  corregido("consentimiento");
                }}
                aria-invalid={err("consentimiento") ? true : undefined}
                aria-describedby={descrito("consentimiento")}
                className="mt-0.5 h-6 w-6 shrink-0"
              />
              <span>
                {modoDemo
                  ? CASILLA_DATOS_FICTICIOS
                  : "Autorizo el uso de mis datos únicamente para coordinar esta ayuda, incluido su procesamiento por un servicio automatizado (IA) para clasificar la solicitud (Ley 1581 de 2012)."}
              </span>
            </label>
            <MensajeCampo id="consentimiento-error" mensaje={err("consentimiento")} />
          </div>
        )}

        {errorEnvio && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">
            <p className="font-semibold">{errorEnvio.general}</p>
            {errorEnvio.reintentable && (
              <button
                type="button"
                onClick={() => void enviar()}
                disabled={enviando}
                className="mt-2 min-h-11 rounded-lg border border-red-700 bg-white px-4 font-semibold text-red-900"
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        {/* Sticky en móvil: el botón principal siempre al alcance del pulgar, respetando la barra del sistema (safe-area). */}
        <div
          className={
            lugar
              ? "pt-3"
              : "sticky bottom-0 -mx-5 bg-white/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur bajo:static sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0"
          }
        >
          <button
            type="submit"
            disabled={enviando}
            className="min-h-14 w-full rounded-lg bg-red-700 p-4 text-base font-semibold text-white disabled:opacity-70"
          >
            {enviando ? "Enviando…" : modoDemo ? "Enviar con datos ficticios" : "Enviar solicitud"}
          </button>
          <p role="status" aria-live="polite" className="sr-only">
            {enviando ? "Enviando tu solicitud…" : ""}
          </p>
        </div>
      </form>
    </main>
  );
}

/** Radio con toda la fila como área táctil (≥ 44 px). */
function OpcionRadio({
  checked,
  onSelect,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input type="radio" name="via" checked={checked} onChange={onSelect} className="h-6 w-6 shrink-0" />
      {children}
    </label>
  );
}

/** El token de seguimiento es la credencial para volver al caso y hablar con quien lo ayude. */
function guardarCredenciales(datos: ResultadoSolicitud): void {
  try {
    localStorage.setItem(CLAVE_ULTIMO_CASO, datos.casoId);
    if (datos.seguimientoToken) localStorage.setItem(CLAVE_SEGUIMIENTO, datos.seguimientoToken);
  } catch {
    /* almacenamiento no disponible: no es crítico */
  }
}
