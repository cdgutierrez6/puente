/**
 * Rate limiter de ventana fija, EN MEMORIA y por proceso. Best-effort: mitiga abuso básico
 * en la superficie pública, pero NO es distribuido — con múltiples instancias hay que moverlo
 * a Redis/Upstash. Documentado como deuda consciente (F5 endurecimiento).
 */
interface Ventana {
  conteo: number;
  reinicioEn: number;
}

const ventanas = new Map<string, Ventana>();

export interface ResultadoLimite {
  permitido: boolean;
  restantes: number;
  reinicioEn: number;
}

export function chequearLimite(
  clave: string,
  maximo: number,
  ventanaMs: number,
  ahora: number = Date.now(),
): ResultadoLimite {
  // Purga probabilística (~1%) de ventanas vencidas: evita fuga de memoria en procesos largos
  // sin el costo de recorrer el mapa en cada llamada.
  if (Math.random() < 0.01) purgarVencidas(ahora);

  const actual = ventanas.get(clave);

  if (!actual || actual.reinicioEn <= ahora) {
    const reinicioEn = ahora + ventanaMs;
    ventanas.set(clave, { conteo: 1, reinicioEn });
    return { permitido: true, restantes: maximo - 1, reinicioEn };
  }

  if (actual.conteo >= maximo) {
    return { permitido: false, restantes: 0, reinicioEn: actual.reinicioEn };
  }

  actual.conteo += 1;
  return { permitido: true, restantes: maximo - actual.conteo, reinicioEn: actual.reinicioEn };
}

/** Limpieza oportunista de ventanas vencidas (evita fuga de memoria en procesos largos). */
export function purgarVencidas(ahora: number = Date.now()): void {
  for (const [k, v] of ventanas) {
    if (v.reinicioEn <= ahora) ventanas.delete(k);
  }
}

/** Solo tests. */
export function _resetLimites(): void {
  ventanas.clear();
}
