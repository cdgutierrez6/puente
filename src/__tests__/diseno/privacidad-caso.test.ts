import { describe, expect, it } from "vitest";
import { TEXTO_ENLACE_SALE_DE_PUENTE, TODOS_LOS_TEXTOS_SOS } from "@/components/sos/textos";
import { componerMensajeCompartir } from "@/components/sos/compartir";
import { codificarPlusCode } from "@/lib/pluscode";
import { encontrarPatrocinio } from "./utiles";

/**
 * Privacidad de quien comparte ubicación o recuerda su caso en el teléfono (R3.1, criterio 4).
 * Lo que SÍ está cableado hoy se prueba; lo que falta cablear en archivos de otras tareas queda
 * como `it.todo` visible en cada corrida (no se oculta ni se finge).
 */
describe("compartir ubicación", () => {
  it("el mensaje lleva el Plus Code y nunca latitud/longitud sueltas", () => {
    const plusCode = codificarPlusCode(4.711, -74.0721);
    const mensaje = componerMensajeCompartir({ plusCode, radioM: 30, numeroEmergencia: "123" });
    expect(mensaje).toContain(plusCode);
    expect(mensaje).not.toMatch(/-?\d{1,3}\.\d{4,}/); // ningún decimal de coordenada
  });

  it("existe el aviso de que el mensaje sale del control de Puente, y es parte del copy vigilado", () => {
    expect(TEXTO_ENLACE_SALE_DE_PUENTE).toMatch(/sale de Puente/);
    expect(TEXTO_ENLACE_SALE_DE_PUENTE).toMatch(/no controla/);
    expect(TODOS_LOS_TEXTOS_SOS).toContain(TEXTO_ENLACE_SALE_DE_PUENTE);
    expect(encontrarPatrocinio(TEXTO_ENLACE_SALE_DE_PUENTE)).toEqual([]);
  });

  it("un Plus Code de 10 dígitos es ~14 m: el mensaje debe acompañarlo del margen cuando se conoce", () => {
    const m = componerMensajeCompartir({ plusCode: "8FVC9G8F+6X", radioM: 120, numeroEmergencia: "123" });
    expect(m).toContain("120 metros");
  });

  // DECISIÓN/CABLEADO PENDIENTE: los archivos siguientes no eran de esta tarea.
  it.todo("CompartirUbicacion.tsx muestra TEXTO_ENLACE_SALE_DE_PUENTE junto a los botones de compartir");
  it.todo("el Plus Code se muestra a 8 dígitos (o con aviso explícito) cuando la lectura es aproximada");
  it.todo("la pestaña 'Mi caso' (token en el href) solo se pinta en /seguimiento y /solicitar, no en /mapa ni /recursos");
  it.todo("'Mi caso' ofrece 'borrar este caso de este teléfono' usando olvidarCasoEnEsteTelefono");
});
