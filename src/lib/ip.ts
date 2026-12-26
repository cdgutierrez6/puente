import { isIP } from "node:net";

/**
 * IP del cliente para rate-limit/auditoría — FUENTE ÚNICA (la usan todas las superficies públicas
 * y la auditoría de reveal).
 *
 * Orden de confianza:
 *  1. `x-vercel-forwarded-for`: lo fija el edge de Vercel y SOBRESCRIBE lo que mande el cliente.
 *  2. `x-real-ip`: lo fija el edge/proxy en otros despliegues.
 *  3. `x-forwarded-for`: sus hops los AÑADE cada proxy por la derecha, así que el único confiable
 *     es el último (el que vio nuestro proxy); lo que el cliente escriba queda a la izquierda.
 *
 * Fuera de Vercel o sin proxy de confianza estos headers son falsificables: esto limita abuso
 * casual, no es un control contra un atacante que elige su IP. Un valor que no sea una IP válida
 * se descarta (si no, rotar basura en el header daría un contador nuevo en cada petición).
 */
export const IP_DESCONOCIDA = "desconocida";

/** Último hop de una lista separada por comas (el más cercano a nosotros). */
function ultimoHop(valor: string): string {
  const hops = valor.split(",").map((s) => s.trim()).filter(Boolean);
  return hops[hops.length - 1] ?? "";
}

/** Acepta solo las cabeceras para servir también a un Server Component, que no tiene `Request`. */
export function ipDe(req: Pick<Request, "headers">): string {
  for (const nombre of ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]) {
    const valor = req.headers.get(nombre);
    if (!valor) continue;
    const candidata = ultimoHop(valor);
    if (isIP(candidata) !== 0) return candidata;
  }
  return IP_DESCONOCIDA;
}
