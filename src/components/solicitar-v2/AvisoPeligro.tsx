import { Aviso } from "../ui";
import { LineaEmergenciaDelLugar } from "../sos/LineaEmergenciaDelLugar";
import { TEXTO_PERSONAS } from "./textos";

/**
 * Aviso que se muestra cuando lo que la persona eligió sugiere riesgo para la vida. El número local
 * va primero y el aviso no promete que alguien llegue: solo manda a llamar. Solo se usa con
 * solicitudes en Colombia (fuera de Colombia hay otra pantalla), por eso el país es fijo.
 */
export function AvisoPeligro() {
  return (
    <Aviso variante="emergencia" titulo="Si hay peligro ahora">
      <div className="mt-2 space-y-3">
        <LineaEmergenciaDelLugar />
        <p>{TEXTO_PERSONAS.peligro}</p>
      </div>
    </Aviso>
  );
}
