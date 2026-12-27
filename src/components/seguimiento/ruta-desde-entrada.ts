/**
 * De lo que la persona pega (su enlace entero o solo el código) a la ruta de su seguimiento.
 *
 * Solo mira la FORMA, sin consultar nada: si el caso existe lo decide `/seguimiento/<token>`, con su
 * límite de uso y su mensaje único de "enlace inválido". Así esta entrada no sirve para enumerar.
 */

/** Alfabeto base64url de `generarToken`; el mínimo descarta palabras sueltas y el máximo, textos pegados por error. */
const CODIGO = /^[A-Za-z0-9_-]{16,200}$/;
const EN_ENLACE = /\/seguimiento\/([A-Za-z0-9_-]+)/;

export function rutaDesdeEntrada(entrada: string): string | null {
  const texto = entrada.trim();
  const codigo = EN_ENLACE.exec(texto)?.[1] ?? texto;
  return CODIGO.test(codigo) ? `/seguimiento/${codigo}` : null;
}
