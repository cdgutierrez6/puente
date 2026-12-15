"use client";

import { useEffect, useState } from "react";
import { horaAbsoluta, horaRelativa } from "./hora-relativa";

/**
 * Hora relativa de un mensaje. El primer render usa `ahoraIso` (el reloj del SERVIDOR) para que el
 * HTML hidratado coincida; luego se actualiza cada 30 s con el reloj del cliente. `title` y
 * `dateTime` llevan la hora absoluta para quien necesite la precisión.
 */
export function HoraRelativa({ fechaIso, ahoraIso }: { fechaIso: string; ahoraIso: string }) {
  const [ahora, setAhora] = useState(() => new Date(ahoraIso));

  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const fecha = new Date(fechaIso);
  return (
    <time dateTime={fechaIso} title={horaAbsoluta(fecha)}>
      {horaRelativa(fecha, ahora)}
    </time>
  );
}
