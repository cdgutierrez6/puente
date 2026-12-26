import { CLASE_FOCO } from "../ui/clases";
import { MAX_DETALLE } from "./respuestas";

/** Texto libre opcional del asistente ("Otra cosa" y la revisión). */
export function CampoDetalle(p: { id: string; etiqueta: string; ayuda: string; valor: string; onCambio: (v: string) => void }) {
  const idAyuda = `ayuda-${p.id}`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={p.id} className="text-base font-semibold">
        {p.etiqueta}
      </label>
      <p id={idAyuda} className="text-sm">
        {p.ayuda}
      </p>
      <textarea
        id={p.id}
        rows={3}
        maxLength={MAX_DETALLE}
        aria-describedby={idAyuda}
        value={p.valor}
        onChange={(e) => p.onCambio(e.target.value)}
        className={`w-full rounded-[12px] border-2 border-[var(--color-linea,#6b665c)] bg-transparent p-3 text-base ${CLASE_FOCO}`}
      />
    </div>
  );
}
