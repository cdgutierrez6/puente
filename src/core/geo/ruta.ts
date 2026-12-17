/**
 * Ruta de una unidad geográfica: ancestros separados por "/", del país hacia abajo.
 *
 *   "CO"  ·  "CO/05"  ·  "CO/05/05001"
 *
 * Por qué existe: el roll-up del K-anonimato sube de una unidad a su padre, y con la ruta eso es
 * manipular un string (sin consultas recursivas). La BD además exige por CHECK que la ruta empiece
 * por el país y tenga exactamente `nivel` separadores (migración M1), así que estas funciones y el
 * CHECK describen lo mismo.
 */

export const SEPARADOR_RUTA = "/";

/** Une el país y los códigos locales de cada nivel. `construirRuta("CO", "05")` → "CO/05". */
export function construirRuta(paisIso2: string, ...codigos: readonly string[]): string {
  if (!/^[A-Z]{2}$/.test(paisIso2)) throw new Error(`paisIso2 inválido: "${paisIso2}" (se esperan 2 letras mayúsculas)`);
  for (const c of codigos) {
    if (c === "" || c.includes(SEPARADOR_RUTA)) throw new Error(`Código de ruta inválido: "${c}"`);
  }
  return [paisIso2, ...codigos].join(SEPARADOR_RUTA);
}

/** Nivel = número de separadores. "CO" → 0, "CO/05/05001" → 2. */
export function nivelDeRuta(ruta: string): number {
  return ruta.split(SEPARADOR_RUTA).length - 1;
}

/** Ruta del padre, o null si ya es un país (nivel 0). */
export function padreDeRuta(ruta: string): string | null {
  const i = ruta.lastIndexOf(SEPARADOR_RUTA);
  return i === -1 ? null : ruta.slice(0, i);
}
