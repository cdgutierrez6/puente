"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

/** Registro self-service de organizaciones/colectivos. La org queda pendiente de aprobación. */

const CATEGORIAS: { valor: string; etiqueta: string }[] = [
  { valor: "RESCATE_BUSQUEDA", etiqueta: "Rescate y búsqueda" },
  { valor: "MEDICO", etiqueta: "Médico" },
  { valor: "AGUA_POTABLE", etiqueta: "Agua potable" },
  { valor: "ALIMENTOS", etiqueta: "Alimentos" },
  { valor: "REFUGIO", etiqueta: "Refugio" },
  { valor: "HIGIENE", etiqueta: "Higiene" },
  { valor: "COMUNICACION", etiqueta: "Comunicación" },
  { valor: "OTROS", etiqueta: "Otros" },
];

type Municipio = { codDane: string; nombre: string; depto: string };

export default function RegistroOrgPage() {
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [nombre, setNombre] = useState("");
  const [contactoNombre, setContactoNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categorias, setCategorias] = useState<string[]>([]);
  const [zonaLabel, setZonaLabel] = useState("");
  const [zonas, setZonas] = useState<{ cod: string; label: string }[]>([]);
  const [acuerdo, setAcuerdo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    fetch("/api/municipios")
      .then((r) => r.json())
      .then((j) => setMunicipios(j.data ?? []))
      .catch(() => {});
  }, []);

  const porEtiqueta = useMemo(() => {
    const m = new Map<string, string>();
    for (const mu of municipios) m.set(`${mu.nombre} — ${mu.depto}`, mu.codDane);
    return m;
  }, [municipios]);

  function toggleCategoria(v: string) {
    setCategorias((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v]));
  }

  function agregarZona() {
    const cod = porEtiqueta.get(zonaLabel);
    if (cod && !zonas.some((z) => z.cod === cod)) {
      setZonas((z) => [...z, { cod, label: zonaLabel }]);
      setZonaLabel("");
    }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (categorias.length === 0) return setError("Elige al menos una categoría de ayuda.");
    if (!acuerdo) return setError("Debes aceptar el tratamiento de datos.");

    setEnviando(true);
    try {
      const resp = await fetch("/api/organizaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          contactoNombre,
          email,
          password,
          descripcion,
          categorias,
          zonaCobertura: zonas.map((z) => z.cod),
          acuerdoDatos: acuerdo, // el payload refleja la elección real (el server exige literal(true))
        }),
      });
      const j = await resp.json();
      if (!resp.ok) {
        setError(j?.error ?? "No se pudo registrar.");
        return;
      }
      setOk(true);
    } catch {
      setError("Fallo de red. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (ok) {
    return (
      <main className="mx-auto max-w-md px-6 py-12">
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-900">
          <h1 className="text-2xl font-bold">Registro recibido 🤝</h1>
          <p className="mt-2 text-sm">
            Un coordinador revisará y aprobará tu organización antes de que puedas reclamar casos y
            ver contactos. Cuando esté aprobada, podrás{" "}
            <Link href="/ingresar" className="font-semibold underline">
              ingresar al panel
            </Link>
            .
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-10">
      <h1 className="text-2xl font-bold">Registrar mi organización</h1>
      <p className="mt-1 text-sm text-gray-600">
        Colectivos y organizaciones que pueden ayudar. Tu registro queda pendiente de aprobación por
        un coordinador (así protegemos a las víctimas).
      </p>

      <form onSubmit={enviar} className="mt-6 space-y-4" noValidate>
        <Field label="Nombre de la organización" v={nombre} set={setNombre} required />
        <Field label="Nombre de contacto" v={contactoNombre} set={setContactoNombre} required />
        <Field label="Correo (para ingresar)" v={email} set={setEmail} type="email" required />
        <Field label="Contraseña (mín. 8)" v={password} set={setPassword} type="password" required />

        <div>
          <label htmlFor="desc" className="block text-sm font-medium">
            ¿Qué puede aportar tu organización?
          </label>
          <textarea
            id="desc"
            required
            rows={3}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-base"
          />
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Categorías de ayuda</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {CATEGORIAS.map((c) => (
              <label key={c.valor} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={categorias.includes(c.valor)} onChange={() => toggleCategoria(c.valor)} />
                {c.etiqueta}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="zona" className="block text-sm font-medium">
            Municipios que cubre <span className="text-gray-400">(opcional; vacío = todo el país)</span>
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="zona"
              list="lista-mpios-reg"
              value={zonaLabel}
              onChange={(e) => setZonaLabel(e.target.value)}
              placeholder="Escribe y agrega…"
              className="flex-1 rounded-lg border border-gray-300 p-3 text-base"
              autoComplete="off"
            />
            <button type="button" onClick={agregarZona} className="rounded-lg border px-3 font-medium">
              Agregar
            </button>
          </div>
          <datalist id="lista-mpios-reg">
            {municipios.map((m) => (
              <option key={m.codDane} value={`${m.nombre} — ${m.depto}`} />
            ))}
          </datalist>
          {zonas.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {zonas.map((z) => (
                <li key={z.cod} className="rounded-full bg-gray-100 px-3 py-1 text-xs">
                  {z.label}{" "}
                  <button type="button" onClick={() => setZonas((v) => v.filter((x) => x.cod !== z.cod))} aria-label={`Quitar ${z.label}`}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label className="flex items-start gap-2 text-xs text-gray-700">
          <input type="checkbox" checked={acuerdo} onChange={(e) => setAcuerdo(e.target.checked)} className="mt-0.5" />
          Autorizo el tratamiento de los datos de mi organización para coordinar ayuda (Ley 1581 de 2012).
        </label>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={enviando} className="w-full rounded-lg bg-gray-900 p-4 text-base font-semibold text-white disabled:opacity-60">
          {enviando ? "Registrando…" : "Registrar organización"}
        </button>
      </form>
    </main>
  );
}

function Field({
  label,
  v,
  set,
  type = "text",
  required,
}: {
  label: string;
  v: string;
  set: (s: string) => void;
  type?: string;
  required?: boolean;
}) {
  const id = label.replace(/\s+/g, "-").toLowerCase();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        value={v}
        onChange={(e) => set(e.target.value)}
        className="mt-1 w-full rounded-lg border border-gray-300 p-3 text-base"
      />
    </div>
  );
}
