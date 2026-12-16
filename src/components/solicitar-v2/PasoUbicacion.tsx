"use client";

import { Boton, Campo, Paso } from "../ui";
import { MOTIVO_SIN_UBICACION } from "../sos/textos";
import type { EstadoUbicacion } from "../../lib/geoloc/useUbicacion";
import type { UbicacionParaEnviar } from "./enviar";
import type { Respuestas } from "./respuestas";
import { TEXTO_UBICACION as T, TITULOS_PASO } from "./textos";

interface Props {
  r: Respuestas;
  cambiar: (parcial: Partial<Respuestas>) => void;
  estado: EstadoUbicacion;
  ubicacion: UbicacionParaEnviar | null;
  onUsarUbicacion: () => void;
  enfocar: boolean;
}

/**
 * Paso 4 (solo con datos reales): ubicación de un toque y teléfono, ambos opcionales. La ubicación
 * se pide solo al tocar el botón (nunca al abrir la pantalla) y siempre se dice con qué margen se leyó.
 */
export function PasoUbicacion({ r, cambiar, estado, ubicacion, onUsarUbicacion, enfocar }: Props) {
  const buscando = r.compartirUbicacion && estado.fase === "buscando";
  const fallo = r.compartirUbicacion && estado.fase === "lista" && !estado.resultado.ok ? estado.resultado : null;

  return (
    <Paso titulo={TITULOS_PASO[3]} enfocar={enfocar}>
      <p className="text-base">{T.ayuda}</p>

      {!r.compartirUbicacion || fallo ? (
        <Boton variante="secundario" icono="ubicacion" anchoCompleto onClick={onUsarUbicacion}>
          {T.boton}
        </Boton>
      ) : (
        <Boton variante="fantasma" anchoCompleto onClick={() => cambiar({ compartirUbicacion: false })}>
          {T.quitar}
        </Boton>
      )}

      <p role="status" aria-live="polite" className="text-base">
        {buscando && T.buscando}
        {ubicacion && T.lista(ubicacion.radioM)}
        {fallo && !fallo.ok && `${MOTIVO_SIN_UBICACION[fallo.motivo]} ${T.noSePudo}`}
      </p>

      <Campo
        nombre="telefono"
        etiqueta={T.telefonoEtiqueta}
        ayuda={T.telefonoAyuda}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={40}
        value={r.telefono}
        onChange={(e) => cambiar({ telefono: e.target.value })}
      />
    </Paso>
  );
}
