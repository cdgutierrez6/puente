import { lineaDeEstado, type EntradaLineaEstado } from "./linea-estado";

/**
 * Línea de estado del caso (Recibido → Revisado → Tomado → Resuelto). Lista ordenada semántica:
 * el estado no depende solo del color (marca ✓ y texto "pendiente") para daltonismo y lectores.
 */
export function LineaEstado(props: EntradaLineaEstado) {
  const pasos = lineaDeEstado(props);
  return (
    <ol aria-label="Estado de tu caso" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {pasos.map((p) => (
        <li
          key={p.id}
          className={`rounded-lg border p-3 text-sm ${
            p.alcanzado ? "border-emerald-700 bg-emerald-50 text-emerald-950" : "border-gray-300 bg-white text-gray-600"
          }`}
        >
          <span className="font-semibold">
            <span aria-hidden="true">{p.alcanzado ? "✓ " : "○ "}</span>
            {p.etiqueta}
          </span>
          <span className="block text-xs">{p.alcanzado ? p.descripcion : "Pendiente"}</span>
        </li>
      ))}
    </ol>
  );
}
