/**
 * Frescura del dato (lección Verificado19s): un caso cuyo `caducaEn` ya pasó está
 * DESACTUALIZADO y necesita re-confirmación antes de movilizar ayuda sobre él.
 */
export function estaDesactualizado(caducaEn: Date | null, ahora: Date = new Date()): boolean {
  return caducaEn !== null && caducaEn.getTime() < ahora.getTime();
}
