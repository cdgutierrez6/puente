import { cookies } from "next/headers";
import { fijarApariencia } from "./acciones";
import { APARIENCIA_POR_DEFECTO, COOKIE_APARIENCIA, OPCIONES_APARIENCIA, leerApariencia } from "./temas";

/**
 * Selector de Apariencia: Claro · Oscuro · Alto contraste · Automático. Es un formulario con
 * una acción de servidor, así que funciona sin JavaScript. El botón de la opción vigente se anuncia
 * como pulsado (`aria-pressed`) y además lleva una marca de texto: el estado no depende del color.
 */
export async function Apariencia() {
  const actual = leerApariencia((await cookies()).get(COOKIE_APARIENCIA)?.value) ?? APARIENCIA_POR_DEFECTO;
  return (
    <form action={fijarApariencia}>
      <fieldset className="m-0 border-0 p-0">
        <legend className="px-3 pb-1 text-sm font-semibold text-tinta-suave-2">Apariencia</legend>
        <div className="grid grid-cols-2 gap-2 px-3 lg:grid-cols-4">
          {OPCIONES_APARIENCIA.map(({ valor, etiqueta }) => (
            <button
              key={valor}
              type="submit"
              name="apariencia"
              value={valor}
              aria-pressed={valor === actual}
              className={`min-h-11 cursor-pointer rounded-lg border-2 px-3 text-sm font-semibold ${
                valor === actual ? "border-accion bg-hueso text-tinta-2" : "border-linea-suave text-tinta-2 hover:bg-hueso"
              }`}
            >
              {etiqueta}
              {valor === actual ? " ✓" : ""}
            </button>
          ))}
        </div>
      </fieldset>
    </form>
  );
}
