import { CLASE_FOCO, claseAlto, unir } from "@/components/ui/clases";
import { VALOR_NO_ENCUENTRO, type LugarElegido, type OpcionLugar } from "./tipos";
import { TEXTO_LUGAR } from "./texto";

interface Props {
  id: string;
  opciones: readonly OpcionLugar[];
  valor: LugarElegido | null;
  onCambio: (v: LugarElegido | null) => void;
  describedBy?: string;
  invalido: boolean;
  deshabilitado: boolean;
}

/** Valor que el <select> debe mostrar para el estado actual (cadena vacía = "Elige de la lista"). */
export function valorDeSelect(valor: LugarElegido | null): string {
  if (!valor) return "";
  return valor.tipo === "opcion" ? valor.codigo : VALOR_NO_ENCUENTRO;
}

/**
 * Select nativo: lo resuelve el sistema (rueda en iOS, diálogo en Android), funciona con lector de
 * pantalla y teclado sin que escribamos nada, y 16 px de letra evita el zoom automático de iOS.
 */
export function SelectNativoLugar(p: Props) {
  return (
    <select
      id={p.id}
      value={valorDeSelect(p.valor)}
      disabled={p.deshabilitado}
      aria-invalid={p.invalido || undefined}
      aria-describedby={p.describedBy}
      onChange={(e) => {
        const v = e.target.value;
        if (v === "") return p.onCambio(null);
        if (v === VALOR_NO_ENCUENTRO) return p.onCambio({ tipo: "no-encuentro", referencia: "" });
        const elegida = p.opciones.find((o) => o.codigo === v);
        p.onCambio(elegida ? { tipo: "opcion", codigo: elegida.codigo, nombre: elegida.nombre } : null);
      }}
      className={unir(
        "w-full min-w-0 rounded-[12px] border-2 bg-transparent px-3 text-base",
        claseAlto("normal"),
        p.invalido ? "border-[var(--color-emergencia,#b42318)]" : "border-[var(--color-linea,#6b665c)]",
        CLASE_FOCO,
      )}
    >
      <option value="">{TEXTO_LUGAR.elige}</option>
      {p.opciones.map((o) => (
        <option key={o.codigo} value={o.codigo}>
          {o.nombre}
        </option>
      ))}
      <option value={VALOR_NO_ENCUENTRO}>{TEXTO_LUGAR.noEncuentro}</option>
    </select>
  );
}
