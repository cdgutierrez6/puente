import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { AVISO_GUIA_SIN_FIRMA } from "@/content/informacion";

/** Va junto a la guía de sismo sin firma y junto a todo enlace que lleve a ella. */
export function AvisoGuiaSinFirma() {
  return (
    <div data-aviso-sin-firma className="mt-3 rounded-lg border-2 border-gray-900 p-4 text-base">
      <p className="font-semibold">{AVISO_GUIA_SIN_FIRMA}</p>
      <p className="mt-1">
        Si hay riesgo para la vida, llama primero al <EnlaceEmergenciaDelLugar className="underline" />.
      </p>
    </div>
  );
}
