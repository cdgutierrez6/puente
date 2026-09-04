"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Formulario de solicitud de ayuda — mobile-first, liviano y accesible.
 * Pensado para baja conectividad: sin dependencias pesadas, un solo POST.
 */

type Municipio = { codDane: string; nombre: string; depto: string };
type ViaIntake = "AUTO_REPORTE" | "TERCERO";

type Resultado = {
  casoId: string;
  prioridadNivel: string;
  categorias: string[];
  fuenteTriage: string;
  seguimientoToken?: string;
};

export default function SolicitarPage() {
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [texto, setTexto] = useState("");
  const [municipioLabel, setMunicipioLabel] = useState("");
  const [via, setVia] = useState<ViaIntake>("AUTO_REPORTE");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [consentimiento, setConsentimiento] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Clave de idempotencia estable por formulario: un reintento tras un fallo de red NO crea
  // un segundo caso (se genera una sola vez, se reusa hasta que un envío tenga éxito).
  const idemKeyRef = useRef<string | null>(null);

  // Accesibilidad: al mostrarse la confirmación, llevamos el foco al título para que el lector
  // de pantalla anuncie el resultado (incluido el aviso del 123 en prioridad crítica). WCAG 4.1.3.
  const tituloRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (resultado) tituloRef.current?.focus();
  }, [resultado]);

  useEffect(() => {
    fetch("/api/municipios")
      .then((r) => r.json())
      .then((j) => setMunicipios(j.data ?? []))
      .catch(() => setError("No se pudo cargar la lista de municipios. Revisa tu conexión."));
  }, []);

  // Mapa etiqueta -> código para resolver el municipio elegido.
  const porEtiqueta = useMemo(() => {
    const m = new Map<string, string>();
    for (const mu of municipios) m.set(`${mu.nombre} — ${mu.depto}`, mu.codDane);
    return m;
  }, [municipios]);

  const codMpio = porEtiqueta.get(municipioLabel) ?? null;

  function capturarUbicacion() {
    if (!navigator.geolocation) {
      setError("Tu dispositivo no permite ubicación automática.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setError("No se pudo obtener tu ubicación. Puedes describirla en el mensaje."),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!codMpio) {
      setError("Selecciona tu municipio de la lista.");
      return;
    }
    if (via === "AUTO_REPORTE" && !consentimiento) {
      setError("Marca el consentimiento para continuar.");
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
          codMpio,
          viaIntake: via,
          canal: "WEB",
          consentimiento,
          contacto:
            nombre || telefono ? { nombre: nombre || undefined, telefono: telefono || undefined } : undefined,
          latExacta: coords?.lat,
          lngExacta: coords?.lng,
        }),
      });
      const j = await resp.json();
      if (!resp.ok) {
        setError(j?.error ?? "No se pudo registrar la solicitud.");
        return;
      }
      setResultado(j.data);
      try {
        localStorage.setItem("puente:ultimo-caso", j.data.casoId);
        // El token de seguimiento es la credencial para volver a su caso y hablar con quien lo ayude.
        if (j.data.seguimientoToken) localStorage.setItem("puente:seguimiento", j.data.seguimientoToken);
      } catch {
        /* almacenamiento no disponible: no es crítico */
      }
    } catch {
      setError("Fallo de red. Tu solicitud no se envió; intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (resultado) {
    const PRIORIDAD_HUMANA: Record<string, string> = {
      CRITICO: "Crítica — la marcamos como riesgo para la vida.",
      ALTO: "Alta — se atenderá lo antes posible.",
      MEDIO: "Media.",
      INFORMATIVO: "Informativa.",
    };
    return (
      <main className="mx-auto max-w-md px-5 py-10">
        <div role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-900">
          <h1 ref={tituloRef} tabIndex={-1} className="text-2xl font-bold outline-none">
            Recibimos tu solicitud 🤍
          </h1>
          <p className="mt-2 text-sm">
            Un coordinador humano la revisará. Prioridad:{" "}
            <strong>{PRIORIDAD_HUMANA[resultado.prioridadNivel] ?? resultado.prioridadNivel}</strong>
          </p>

          {resultado.prioridadNivel === "CRITICO" && (
            <p role="alert" className="mt-3 rounded-lg bg-red-600 p-3 text-sm font-semibold text-white">
              Si el peligro es AHORA, no esperes:{" "}
              <a href="tel:123" className="underline">
                llama al 123
              </a>
              .
            </p>
          )}

          <p className="mt-4 text-sm">Mientras esperas:</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-emerald-900">
            <li>Mantén la calma y protégete de las réplicas.</li>
            <li>Si puedes, ahorra batería y usa mensajes de texto.</li>
            <li>
              Consulta la{" "}
              <a href="/recursos" className="underline">
                guía de seguridad y las líneas de emergencia
              </a>
              .
            </li>
          </ul>

          {resultado.seguimientoToken ? (
            <div className="mt-4">
              <p className="text-sm font-medium">Sigue tu caso y habla con quien te ayude aquí:</p>
              <a
                href={`/seguimiento/${resultado.seguimientoToken}`}
                className="mt-1 block break-all rounded-lg bg-white px-3 py-3 text-center text-sm font-semibold text-emerald-800 underline"
              >
                Abrir mi seguimiento
              </a>
              <p className="mt-2 text-xs text-emerald-800">
                Guarda este enlace: es privado y te permite volver desde este u otro dispositivo. Lo
                guardamos en este dispositivo automáticamente.
              </p>
            </div>
          ) : (
            <>
              <p className="mt-4 text-sm">Guarda este código para hacer seguimiento:</p>
              <p className="mt-1 break-all rounded-lg bg-white/70 p-3 font-mono text-xs">{resultado.casoId}</p>
              <p className="mt-2 text-xs text-emerald-800">Lo guardamos en este dispositivo automáticamente.</p>
            </>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Pedir ayuda</h1>
      <p className="mt-1 text-sm text-gray-600">
        Cuéntanos qué necesitas. Es rápido y funciona con poca señal.
      </p>

      <form onSubmit={enviar} className="mt-6 space-y-5" noValidate>
        <div>
          <label htmlFor="texto" className="block text-sm font-medium">
            ¿Qué necesitas? <span className="text-red-600">*</span>
          </label>
          <textarea
            id="texto"
            required
            rows={4}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Ej: Somos 3 personas, hay un adulto mayor y no tenemos agua."
            className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-base"
          />
        </div>

        <div>
          <label htmlFor="municipio" className="block text-sm font-medium">
            Municipio <span className="text-red-600">*</span>
          </label>
          <input
            id="municipio"
            list="lista-municipios"
            value={municipioLabel}
            onChange={(e) => setMunicipioLabel(e.target.value)}
            placeholder="Escribe y selecciona…"
            className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-base"
            autoComplete="off"
          />
          <datalist id="lista-municipios">
            {municipios.map((m) => (
              <option key={m.codDane} value={`${m.nombre} — ${m.depto}`} />
            ))}
          </datalist>
        </div>

        <fieldset>
          <legend className="text-sm font-medium">¿Para quién es la ayuda?</legend>
          <div className="mt-2 space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="via"
                checked={via === "AUTO_REPORTE"}
                onChange={() => setVia("AUTO_REPORTE")}
              />
              Para mí / mi familia
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="via"
                checked={via === "TERCERO"}
                onChange={() => setVia("TERCERO")}
              />
              Reporto por otra persona
            </label>
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="nombre" className="block text-sm font-medium">
              Nombre <span className="text-gray-400">(opcional)</span>
            </label>
            <input
              id="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-base"
            />
          </div>
          <div>
            <label htmlFor="telefono" className="block text-sm font-medium">
              Teléfono <span className="text-gray-400">(opcional)</span>
            </label>
            <input
              id="telefono"
              inputMode="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-base"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={capturarUbicacion}
          className="w-full rounded-lg border border-gray-300 p-3 text-sm font-medium"
        >
          {coords ? "📍 Ubicación capturada" : "📍 Usar mi ubicación (opcional)"}
        </button>

        {via === "AUTO_REPORTE" && (
          <label className="flex items-start gap-2 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={consentimiento}
              onChange={(e) => setConsentimiento(e.target.checked)}
              className="mt-0.5"
            />
            Autorizo el uso de mis datos únicamente para coordinar esta ayuda, incluido su
            procesamiento por un servicio automatizado (IA) para clasificar la solicitud (Ley 1581
            de 2012).
          </label>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-lg bg-red-600 p-4 text-base font-semibold text-white disabled:opacity-60"
        >
          {enviando ? "Enviando…" : "Enviar solicitud"}
        </button>
      </form>
    </main>
  );
}
