/**
 * Teclado del combobox como función PURA (patrón ARIA 1.2 "list autocomplete").
 *
 * Por qué fuera del componente: es lo que más se rompe sin que nadie lo note y no hay DOM en los
 * tests unitarios. Aquí es una tabla de transiciones que se prueba entera.
 *
 * `total` cuenta TODAS las filas de la lista, incluida la de "No encuentro mi lugar" (siempre es
 * la última). `activo = -1` significa "ninguna resaltada": Enter entonces no elige nada.
 */
export interface EstadoLista {
  readonly abierto: boolean;
  readonly activo: number;
}

export type TeclaCombobox = "ArrowDown" | "ArrowUp" | "Enter" | "Escape" | "Tab" | (string & {});

export interface ResultadoTecla {
  readonly estado: EstadoLista;
  /** "elegir-activo": el componente debe elegir la fila `estado.activo` (aún con la lista abierta en `estado`). */
  readonly efecto: "ninguno" | "elegir-activo";
  /** true si hay que llamar a `preventDefault` (para que Enter no envíe el formulario ni las flechas muevan el cursor). */
  readonly prevenirDefecto: boolean;
}

const nada = (estado: EstadoLista): ResultadoTecla => ({ estado, efecto: "ninguno", prevenirDefecto: false });

export function alPulsarTecla(estado: EstadoLista, tecla: TeclaCombobox, total: number): ResultadoTecla {
  if (total <= 0) return nada(estado);
  const activo = Math.min(estado.activo, total - 1);

  switch (tecla) {
    case "ArrowDown": {
      // Cerrada: abre sin mover. Abierta: avanza y da la vuelta al final.
      const siguiente = !estado.abierto ? activo : (activo + 1) % total;
      return { estado: { abierto: true, activo: siguiente }, efecto: "ninguno", prevenirDefecto: true };
    }
    case "ArrowUp": {
      const anterior = !estado.abierto ? (activo < 0 ? total - 1 : activo) : activo <= 0 ? total - 1 : activo - 1;
      return { estado: { abierto: true, activo: anterior }, efecto: "ninguno", prevenirDefecto: true };
    }
    case "Enter":
      // Solo se intercepta con la lista abierta y una fila resaltada: en cualquier otro caso Enter
      // hace lo de siempre (enviar el formulario), para no atrapar a quien ya terminó.
      if (estado.abierto && activo >= 0) return { estado: { abierto: false, activo }, efecto: "elegir-activo", prevenirDefecto: true };
      return nada(estado);
    case "Escape":
      return estado.abierto ? { estado: { abierto: false, activo }, efecto: "ninguno", prevenirDefecto: true } : nada(estado);
    case "Tab":
      // No se atrapa el foco: Tab cierra y deja seguir.
      return estado.abierto ? { estado: { abierto: false, activo }, efecto: "ninguno", prevenirDefecto: false } : nada(estado);
    default:
      return nada(estado);
  }
}
