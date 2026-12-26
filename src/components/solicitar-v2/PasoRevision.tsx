"use client";

import { Paso } from "../ui";
import { CLASE_FOCO } from "../ui/clases";
import { AvisoPeligro } from "./AvisoPeligro";
import type { UbicacionParaEnviar } from "./enviar";
import {
  FICHA_POR_CATEGORIA,
  FICHA_VULNERABILIDAD,
  MAX_DETALLE,
  ORDEN_FICHAS,
  haySenalDePeligro,
  nombreDelLugar,
  type Respuestas,
} from "./respuestas";
import { TEXTO_REVISION as T, TITULOS_PASO } from "./textos";

interface Props {
  r: Respuestas;
  cambiar: (parcial: Partial<Respuestas>) => void;
  ubicacion: UbicacionParaEnviar | null;
  modoDemo: boolean;
  error: string | null;
  enfocar: boolean;
}

/** Paso 5: resumen de lo elegido y, con datos reales, el consentimiento. El envío lo hace el botón del pie. */
export function PasoRevision({ r, cambiar, ubicacion, modoDemo, error, enfocar }: Props) {
  const necesidades = ORDEN_FICHAS.filter((c) => r.categorias.includes(c)).map((c) => FICHA_POR_CATEGORIA[c].etiqueta);
  const grupos = FICHA_VULNERABILIDAD.filter((f) => r.vulnerabilidad[f.clave]).map((f) => f.etiqueta.toLowerCase());
  const telefono = r.telefono.trim();

  return (
    <Paso titulo={TITULOS_PASO[4]} enfocar={enfocar}>
      <dl className="flex flex-col gap-3 rounded-[16px] border-2 border-[var(--color-linea,#6b665c)] p-4 text-base">
        <Fila nombre={T.lugar} valor={nombreDelLugar(r)} />
        <Fila nombre={T.necesidades} valor={necesidades.join(", ")} />
        <Fila nombre={T.personas} valor={[String(r.personas), ...grupos].join(" · ")} />
        {!modoDemo && ubicacion && <Fila nombre={T.ubicacion} valor={T.ubicacionLista} />}
        {!modoDemo && telefono && <Fila nombre={T.telefono} valor={telefono} />}
      </dl>

      {haySenalDePeligro(r) && <AvisoPeligro />}

      <div className="flex flex-col gap-1">
        <label htmlFor="detalle" className="text-base font-semibold">
          {T.detalleEtiqueta}
        </label>
        <p id="ayuda-detalle" className="text-sm">
          {modoDemo ? T.detalleAyudaDemo : T.detalleAyuda}
        </p>
        <textarea
          id="detalle"
          rows={3}
          maxLength={MAX_DETALLE}
          aria-describedby="ayuda-detalle"
          value={r.detalle}
          onChange={(e) => cambiar({ detalle: e.target.value })}
          className={`w-full rounded-[12px] border-2 border-[var(--color-linea,#6b665c)] bg-transparent p-3 text-base ${CLASE_FOCO}`}
        />
      </div>

      {!modoDemo && (
        <>
          <Casilla
            id="por-otra-persona"
            marcada={r.porOtraPersona}
            onCambio={(porOtraPersona) => cambiar({ porOtraPersona })}
            texto={T.porOtraPersona}
          />
          {!r.porOtraPersona && (
            <Casilla
              id="consentimiento"
              marcada={r.consentimiento}
              onCambio={(consentimiento) => cambiar({ consentimiento })}
              texto={T.consentimiento}
              invalida={Boolean(error)}
            />
          )}
        </>
      )}
      {error && (
        <p role="alert" className="text-base font-semibold">
          {error}
        </p>
      )}
      <p className="text-base">{T.alcance}</p>
    </Paso>
  );
}

function Fila({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div>
      <dt className="text-sm font-semibold">{nombre}</dt>
      <dd>{valor}</dd>
    </div>
  );
}

function Casilla(p: { id: string; marcada: boolean; onCambio: (v: boolean) => void; texto: string; invalida?: boolean }) {
  return (
    <label htmlFor={p.id} className="flex min-h-12 cursor-pointer items-start gap-3 text-base">
      <input
        id={p.id}
        type="checkbox"
        checked={p.marcada}
        aria-invalid={p.invalida || undefined}
        onChange={(e) => p.onCambio(e.target.checked)}
        className={`mt-0.5 h-6 w-6 shrink-0 ${CLASE_FOCO}`}
      />
      <span>{p.texto}</span>
    </label>
  );
}
