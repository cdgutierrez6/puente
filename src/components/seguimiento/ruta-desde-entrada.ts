import { esTokenSeguimientoValido } from "../../lib/formato-token";

/**
 * De lo que la persona pega (su enlace entero o solo el código) a la ruta de su seguimiento.
 *
 * Solo mira la FORMA, sin consultar nada: si el caso existe lo decide `/seguimiento/<token>`, con su
 * límite de uso y su mensaje único de "enlace inválido". Así esta entrada no sirve para enumerar.
 */

const EN_ENLACE = /\/seguimiento\/([A-Za-z0-9_-]+)/;

export function rutaDesdeEntrada(entrada: string): string | null {
  const texto = entrada.trim();
  const codigo = EN_ENLACE.exec(texto)?.[1] ?? texto;
  return esTokenSeguimientoValido(codigo) ? `/seguimiento/${codigo}` : null;
}
